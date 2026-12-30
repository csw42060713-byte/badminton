/* ============================================================
 * js/report.js — 주간 / 월간 상세 리포트 (bm-v1.41.1)
 *
 *  사용자가 고른 3번째 기능 — 일지 & AI · MY에서 한 번 눌러 여는 리포트.
 *   · 주간 = 최근 7일 vs 직전 7일 / 월간 = 이번 달 1일~오늘 vs 지난달 같은 날짜까지
 *     (bm-v1.135.0 — 월초에 지난달 한 달 전체와 비교해 급감처럼 보이던 것을 고쳤습니다)
 *   · state.data.records(내 일지)만 셉니다. 새 시트 칸·새 DB 컬럼 없이 계산만 합니다.
 *   · 1) 운동량·승률(전체 + 접전 3점차) 변화
 *     2) 가장 자주 뜬 약점 TOP 3 (빈도 · 비중 막대 · 지난 기간 대비 증감)
 *     3) 반복된 통증 부위 + 주의 안내
 *     4) 다음 주 / 다음 달 맞춤 훈련 방향 2~3줄
 *   · AI 문구는 화면에 그대로 나가는 쉬운 코트 말투입니다
 *     (전문용어·논문 수치는 여기에 쓰지 않습니다).
 *   · 같은 입력이면 같은 결과(순수 함수). opts.now로 날짜를 고정할 수 있습니다.
 * ============================================================ */
(function (root) {
  'use strict';
  var BM = root.BM = root.BM || {};
  var U = BM.util, D = BM.domain;
  var UI = BM.ui;
  var hasDom = typeof document !== 'undefined' && !!document.createElement;

  var CLOSE_MARGIN = 3;      /* 접전 기준 — 3점차 이내 */
  var TOP_N = 3;             /* 약점 TOP 3 */
  var WEEK_DAYS = 7;

  /* 통증 부위별 한 줄 관리 (쉬운 말 · 화면에 그대로) */
  var PAIN_TIP = {
    '목': '고개 숙인 자세를 줄이고, 턱 당기기를 하루 두 번 해 보세요.',
    '어깨': '스매시·클리어 개수를 절반으로 줄이고 어깨 뒤쪽 풀기를 먼저 하세요.',
    '허리': '셔틀 주울 때 무릎을 굽히고, 허리를 젖히는 동작은 줄여 보세요.',
    '팔꿈치': '그립 힘을 빼고 손목을 천천히 내리는 운동을 주 3번 해 보세요.',
    '무릎': '점프·계단·깊은 런지 수를 줄이고 무릎 주변 근육부터 강화해 보세요.',
    '손목': '손목 스냅을 줄이고, 아플 때는 테이핑부터 해 보세요.',
    '아킬레스건': '점프·급정지 수를 줄이고 운동 전 종아리 워밍업 10분을 꼭 챙기세요.',
    '발목': '발목 돌리기로 풀고, 한 발 착지로 버티는 연습부터 해 보세요.'
  };

  /* 통증 부위별 '다음 주'에 할 일 — 위 주의 상자(PAIN_TIP)와 같은 말을 반복하지 않도록
   * 방향 줄에서는 다음 주 계획 쪽으로 한 번만 말합니다. */
  var PAIN_NEXT = {
    '목': '목은 다음 주에 하루 쉬는 날을 먼저 넣고, 스매시 연습 뒤 목 스트레칭을 붙여 보세요.',
    '어깨': '어깨는 다음 주에 머리 위로 치는 훈련을 하루만 넣고, 나머지 날은 뒤쪽 근육 강화로 채워 보세요.',
    '허리': '허리는 다음 주에 무게 훈련을 하루 줄이고, 코트 들어가기 전 코어 5분을 먼저 챙겨 보세요.',
    '팔꿈치': '팔꿈치는 다음 주에 스매시 개수를 절반으로 두고, 손목 천천히 내리기를 주 3번 넣어 보세요.',
    '무릎': '무릎은 다음 주에 점프·계단 훈련을 하루 빼고, 회복 날에 무릎 주변 근육을 채워 보세요.',
    '손목': '손목은 다음 주에 스냅을 쓰는 샷을 줄이고, 그립 두께부터 한 번 확인해 보세요.',
    '아킬레스건': '아킬레스건은 다음 주에 점프·급정지를 줄이고, 운동 전 종아리 워밍업을 10분 꼭 넣어 보세요.',
    '발목': '발목은 다음 주에 한 발 착지 버티기를 매일 5분씩 넣고, 테이핑부터 챙겨 보세요.'
  };

  /* ---------- 날짜 ---------- */
  function dateOf(v) {
    if (v instanceof Date) return new Date(v.getFullYear(), v.getMonth(), v.getDate());
    var p = U.parseYmd(v || '');
    if (p) return p;
    var t = new Date();
    return new Date(t.getFullYear(), t.getMonth(), t.getDate());
  }

  function shortOf(key) {
    var d = U.parseYmd(key);
    return d ? (d.getMonth() + 1) + '월 ' + d.getDate() + '일' : String(key || '');
  }

  function monthOf(key) {
    var d = U.parseYmd(key);
    return d ? d.getFullYear() + '년 ' + (d.getMonth() + 1) + '월' : String(key || '');
  }

  /* 짧은 날짜 표기 — 비교 기간을 '11/1~11/3'처럼 한눈에 (bm-v1.135.0) */
  function mdOf(key) {
    var d = U.parseYmd(key);
    if (!d) return String(key || '');
    return (d.getMonth() + 1) + '/' + d.getDate();
  }
  function mdRangeOf(from, to) {
    if (String(from) === String(to)) return mdOf(from);   /* 하루뿐이면 '11/1' */
    return mdOf(from) + '~' + mdOf(to);
  }

  /* 기간 창 — 주간은 최근 7일/직전 7일, 월간은 이번 달 1일~오늘 /
   * 지난달 '같은 날짜까지' (bm-v1.135.0)
   *  · 예전엔 월초에도 지난달 한 달 전체와 비교해 12/3에 '-19회 · -770분'처럼
   *    운동량이 급감한 것처럼 보였습니다. 이제 지난달 같은 기간(11/1~11/3)과 셉니다.
   *  · 지난달에 없는 날짜(예: 31일)면 그 달 말일까지만 셉니다. */
  function period(mode, now) {
    var today = dateOf(now);
    if (mode === 'month') {
      var from = new Date(today.getFullYear(), today.getMonth(), 1);
      var prevFrom = new Date(today.getFullYear(), today.getMonth() - 1, 1);
      var prevLast = new Date(today.getFullYear(), today.getMonth(), 0);
      var sameDay = new Date(today.getFullYear(), today.getMonth() - 1, today.getDate());
      /* 같은 날짜가 지난달에 없으면(31일 등) Date가 다음 달로 넘어가므로 그 달 말일로 */
      var prevTo = sameDay.getMonth() === prevFrom.getMonth() && sameDay.getFullYear() === prevFrom.getFullYear()
        ? sameDay : prevLast;
      return {
        mode: 'month', days: today.getDate(),
        from: U.ymd(from), to: U.ymd(today),
        prevFrom: U.ymd(prevFrom), prevTo: U.ymd(prevTo),
        prevDays: Math.round((prevTo.getTime() - prevFrom.getTime()) / 86400000) + 1
      };
    }
    return {
      mode: 'week', days: WEEK_DAYS,
      from: U.ymd(U.addDays(today, -(WEEK_DAYS - 1))), to: U.ymd(today),
      prevFrom: U.ymd(U.addDays(today, -(WEEK_DAYS * 2 - 1))), prevTo: U.ymd(U.addDays(today, -WEEK_DAYS)),
      prevDays: WEEK_DAYS
    };
  }

  /* ---------- 한 기간의 숫자 ---------- */
  /* 한 일지에 남긴 게임들 — 여러 경기(games)가 있으면 그것, 없으면 한 경기(score) */
  function gamesOf(r) {
    if (!r) return [];
    var list = (r.games && r.games.length) ? r.games : (r.score ? [r.score] : []);
    var out = [];
    (list || []).forEach(function (g) {
      if (!g) return;
      var a = Number(g.a), b = Number(g.b);
      if (!isFinite(a) || !isFinite(b)) return;
      out.push({ a: a, b: b });
    });
    return out;
  }

  function aggregate(records, from, to) {
    var acc = {
      sessions: 0, minutes: 0, minuteSessions: 0, days: [],
      games: 0, wins: 0, losses: 0, draws: 0, rate: null,
      close: { games: 0, wins: 0, losses: 0, rate: null },
      weak: {}, weakTotal: 0,
      pain: {}, painTotal: 0
    };
    (records || []).forEach(function (r) {
      if (!r) return;
      var key = D.dayKey(r.date);
      if (!key || key < from || key > to) return;
      acc.sessions++;
      /* 2026-12-15 06:00 점검 — 운동 시간을 적은 일지 수를 따로 셉니다.
       *  시간을 비우고 컨디션·약점만 적은 날을 '0분 운동한 날'처럼 보여 주지 않으려면
       *  '적은 일지가 몇 건인지'를 알아야 합니다. */
      var mins = U.num(r.minutes, 0) || 0;
      acc.minutes += mins;
      if (mins > 0) acc.minuteSessions++;
      if (acc.days.indexOf(key) < 0) acc.days.push(key);

      gamesOf(r).forEach(function (g) {
        var res = D.resultFromScore(g);
        acc.games++;
        if (res === '무') { acc.draws++; }
        else if (res === '승') acc.wins++;
        else acc.losses++;
        if (res !== '무' && Math.abs(g.a - g.b) <= CLOSE_MARGIN) {
          acc.close.games++;
          if (res === '승') acc.close.wins++;
          else acc.close.losses++;
        }
      });

      var seenW = {};
      (r.weakness || []).forEach(function (w) {
        var name = String(w == null ? '' : w).trim();
        if (!name || seenW[name]) return;
        seenW[name] = 1;
        acc.weak[name] = (acc.weak[name] || 0) + 1;
        acc.weakTotal++;
      });
      var seenP = {};
      (r.pain || []).forEach(function (p) {
        var name = String(p == null ? '' : p).trim();
        if (!name || seenP[name]) return;
        seenP[name] = 1;
        acc.pain[name] = (acc.pain[name] || 0) + 1;
        acc.painTotal++;
      });
    });
    acc.rate = (acc.wins + acc.losses) ? Math.round((acc.wins / (acc.wins + acc.losses)) * 100) : null;
    acc.close.rate = (acc.close.wins + acc.close.losses)
      ? Math.round((acc.close.wins / (acc.close.wins + acc.close.losses)) * 100) : null;
    return acc;
  }

  /* 이름별 횟수 → 많은 순 · 동률이면 사전(VOCAB) 순서 (항상 같은 결과) */
  function rank(map, vocab) {
    var order = {};
    (vocab || []).forEach(function (n, i) { order[n] = i; });
    return Object.keys(map).map(function (name) {
      return { name: name, n: map[name] };
    }).sort(function (a, b) {
      if (b.n !== a.n) return b.n - a.n;
      var oa = order[a.name] == null ? 99 : order[a.name];
      var ob = order[b.name] == null ? 99 : order[b.name];
      return oa - ob || (a.name < b.name ? -1 : 1);
    });
  }

  /* ---------- 리포트 계산 ----------
   * build(records, { mode:'week'|'month', now, role, level }) */
  function build(records, opts) {
    opts = opts || {};
    var mode = opts.mode === 'month' ? 'month' : 'week';
    /* 2026-12-28 점심 점검 ③ — 주간 '직전 7일 보기'(shift = 1):
     *  최근 7일이 비어 있어도 직전 7일 기록을 그 주의 '최근 7일'로 놓고 같은 리포트를 계산합니다.
     *  (비교 기간은 그 전 7일이 됩니다) */
    var shift = (mode === 'week' && opts.shift === 1) ? 1 : 0;
    var baseNow = shift ? U.addDays(dateOf(opts.now), -(WEEK_DAYS * shift)) : opts.now;
    var w = period(mode, baseNow);
    var cur = aggregate(records, w.from, w.to);
    var prev = aggregate(records, w.prevFrom, w.prevTo);

    var weakTop = rank(cur.weak, D.VOCAB.weakness).slice(0, TOP_N).map(function (it) {
      var before = prev.weak[it.name] || 0;
      return {
        name: it.name, n: it.n,
        share: cur.weakTotal ? Math.round((it.n / cur.weakTotal) * 100) : 0,
        prev: before, diff: it.n - before
      };
    });
    var pains = rank(cur.pain, D.VOCAB.pain).map(function (it) {
      return { name: it.name, n: it.n, prev: prev.pain[it.name] || 0 };
    });
    /* 직전 7일 요약(빈 주간 화면)에 쓸 약점·통증 — prev 기간 기준 */
    var prevWeaknesses = rank(prev.weak, D.VOCAB.weakness).slice(0, TOP_N).map(function (it) {
      return { name: it.name, n: it.n, share: prev.weakTotal ? Math.round((it.n / prev.weakTotal) * 100) : 0 };
    });
    var prevPains = rank(prev.pain, D.VOCAB.pain).map(function (it) {
      return { name: it.name, n: it.n };
    });

    var out = {
      mode: mode,
      shift: shift,
      modeLabel: mode === 'month' ? '월간' : '주간',
      /* 2026-12-22 저녁 점검 ① — 리포트 '주간' 탭은 굴러가는 최근 7일(오늘 포함 7일) 기준입니다.
       *  예전엔 기간은 최근 7일인데 문구는 '이번 주'·'지난주'·'다음 주'라서
       *  달력 주(월~일) 기준인 일지 & AI의 '주간 약점 챌린지'와 숫자가 달라 보였습니다.
       *  기간 계산(최근 7일 vs 직전 7일)은 그대로 두고 문구만 '최근 7일'·'직전 7일'·'다음 7일'로 맞춥니다. */
      periodLabel: mode === 'month' ? '이번 달' : (shift ? '직전 7일' : '최근 7일'),
      /* 월간은 '지난달 한 달'이 아니라 '지난달 같은 날짜까지'와 비교합니다 (bm-v1.135.0) */
      prevPeriodLabel: mode === 'month' ? '지난달 동기' : (shift ? '그 전 7일' : '직전 7일'),
      nextLabel: mode === 'month' ? '다음 달' : '다음 7일',
      from: w.from, to: w.to, days: w.days,
      prevFrom: w.prevFrom, prevTo: w.prevTo, prevDays: w.prevDays,
      rangeText: mode === 'month'
        ? monthOf(w.from) + ' ' + (+w.from.slice(8, 10)) + '일 ~ ' + shortOf(w.to)
        : (shift ? '직전 7일' : '최근 7일') + ' · ' + shortOf(w.from) + ' ~ ' + shortOf(w.to) + ' (' + w.days + '일)',
      prevRangeText: shortOf(w.prevFrom) + ' ~ ' + shortOf(w.prevTo),
      /* 비교 기간을 화면에서 한눈에 — 예: '지난달 동기(11/1~11/3) 대비' */
      compareShort: mode === 'month' ? '지난달 동기 대비' : (shift ? '그 전 7일 대비' : '직전 7일 대비'),
      compareText: mode === 'month'
        ? '지난달 동기(' + mdRangeOf(w.prevFrom, w.prevTo) + ') 대비 · 같은 날짜까지 비교했어요'
        : (shift ? '그 전 7일' : '직전 7일') + '(' + shortOf(w.prevFrom) + ' ~ ' + shortOf(w.prevTo) + ')과 비교했어요',
      /* 일지 & AI의 '주간 약점 챌린지'가 세는 달력 주(월~일) — 주간 탭에서 기간이 다르다고 알려 줄 때 씁니다 */
      calendarWeekText: (function () {
        var t = dateOf(opts.now);
        var ws = (D.weekStartOf ? D.weekStartOf(t) : null);
        return ws ? mdRangeOf(U.ymd(ws), U.ymd(U.addDays(ws, 6))) : '';
      })(),
      current: cur, prev: prev,
      volumeDiff: cur.sessions - prev.sessions,
      minutesDiff: cur.minutes - prev.minutes,
      rateDiff: (cur.rate != null && prev.rate != null) ? cur.rate - prev.rate : null,
      closeDiff: (cur.close.rate != null && prev.close.rate != null) ? cur.close.rate - prev.close.rate : null,
      weaknesses: weakTop,
      pains: pains,
      repeatedPains: pains.filter(function (p) { return p.n >= 2; }),
      prevWeaknesses: prevWeaknesses,
      prevPains: prevPains,
      role: opts.role || '',
      level: opts.level || '',
      /* 2026-12-20 06:00 점검 — 메인 '최근 기록'은 최신 8건만 보여 주는데
       *  리포트는 이 기간 기록 전체를 셉니다. 달라 보이지 않게 이번 기간 기록 중
       *  목록에 안 보이는 건수(hiddenInPeriod)를 함께 담아 화면에서 풀어 말합니다. */
      recentLimit: 8,
      hiddenInPeriod: U.sortBy(records || [], function (r) {
        return ((r && r.date) || '') + ((r && r.createdAt) || '');
      }, true).slice(8).filter(function (r) {
        var key = D.dayKey(r && r.date);
        return key && key >= w.from && key <= w.to;
      }).length,
      empty: cur.sessions === 0,
      /* 주간인데 최근 7일만 비었고 직전 7일에 일지가 있으면 [직전 7일 보기]를 엽니다 */
      canViewPrev: mode === 'week' && !shift && cur.sessions === 0 && prev.sessions > 0
    };
    out.direction = out.empty ? [] : direction(out);
    return out;
  }

  /* ---------- 쉬운 말 조사 ---------- */
  function hasJong(s) {
    var str = String(s == null ? '' : s);
    if (!str) return false;
    var c = str.charCodeAt(str.length - 1);
    if (c < 0xac00 || c > 0xd7a3) return false;
    return (c - 0xac00) % 28 !== 0;
  }
  function iga(s) { return s + (hasJong(s) ? '이' : '가'); }

  /* 약점 → 바로 해 볼 드릴 한 줄 (초보자 가이드가 있으면 그 문장) */
  function drillLine(name) {
    var d = (BM.beginner && BM.beginner.drillForSkill) ? BM.beginner.drillForSkill(name) : null;
    if (d && d.name) return d.name + ' 드릴 ' + d.sets + '부터 — ' + d.point;
    return name + ' 기본 동작을 짧게 여러 번 나눠서 해 보세요.';
  }

  function proItemFor(weak) {
    if (weak === '풋워크') return '풋워크';
    if (weak === '스매시') return '스매시';
    return '스트록';
  }

  /* 유형(초보·동호인·선수·코치)에 맞춘 다음 한 걸음
   * 아픈 부위가 있으면 '풋워크 드릴 10분' 같은 훈련 권유 대신 회복 안내 (bm-v1.72.0) */
  function roleLine(role, weak, hasPain) {
    var w = weak || '';
    if (hasPain) {
      if (role === 'player') return '아픈 부위가 가라앉을 때까지는 7대 훈련 중 회복·유연성 항목만 챙기고 드릴은 쉬어 가세요.';
      if (role === 'coach') return '아픈 부위를 말한 선수는 그 부위 드릴을 빼고 회복 위주로 피드백해 주세요.';
      if (role === 'beginner') return '4주 루틴은 아픈 부위가 편해진 뒤에 이어 가고, 오늘은 가벼운 스트레칭만 해 보세요.';
      return '아픈 부위가 편해질 때까지는 드릴 대신 가벼운 몸풀기와 스트레칭으로 시작해 보세요.';
    }
    if (role === 'player') {
      return w
        ? '선수 루틴은 그대로 두고, 7대 훈련의 ' + proItemFor(w) + ' 세트만 하나 더 가져가 보세요.'
        : '선수 루틴은 그대로 두고, 7대 훈련에서 가장 적게 한 항목 세트를 하나 더 가져가 보세요.';
    }
    if (role === 'coach') {
      return w
        ? '코치 유형이니 선수 일지에서 ' + iga(w) + ' 반복되는지 묶어서 한 번에 피드백해 주세요.'
        : '코치 유형이니 선수 일지에서 같은 약점이 반복되는지 묶어서 피드백해 주세요.';
    }
    if (role === 'beginner') {
      return w
        ? '4주 루틴 순서대로 하고, ' + w + ' 연습은 5분만 먼저 넣어 보세요.'
        : '4주 루틴 순서대로 하고, 오늘 배운 동작 하나만 5분 더 해 보세요.';
    }
    return w
      ? '게임에 들어가기 전에 ' + w + ' 드릴 10분을 먼저 하고 치면 훨씬 편해요.'
      : '게임에 들어가기 전에 10분 몸풀기와 기본 스트록을 먼저 하면 실수가 줄어요.';
  }

  /* 다음 주/달 맞춤 방향 — 2~3줄 */
  function direction(r) {
    var c = r.current;
    var out = [];
    var top = r.weaknesses[0];

    /* 1) 가장 자주 나온 약점 + 바로 할 드릴 */
    if (top) {
      out.push(iga(top.name) + ' ' + r.periodLabel + ' ' + top.n + '번 나왔어요. ' + drillLine(top.name));
    } else if (c.sessions) {
      out.push('일지는 ' + c.sessions + '번 남겼어요. 다음에는 약점 기술을 한 칸 같이 남기면 다음 훈련을 더 또렷하게 골라 드릴 수 있어요.');
    }

    /* 2) 통증이 먼저, 없으면 접전·승률 */
    var rep = r.repeatedPains[0];
    if (rep) {
      /* PAIN_NEXT 는 '다음 주'라고 적혀 있습니다 — 주간은 최근 7일 기준이므로 '다음 7일',
       * 월간은 '다음 달'로 바꿔 같은 뜻의 기간 이름을 씁니다. */
      var pn = PAIN_NEXT[rep.name];
      if (pn) pn = pn.replace('다음 주', r.mode === 'month' ? '다음 달' : '다음 7일');
      out.push(pn || (iga(rep.name) + ' ' + r.periodLabel + ' ' + rep.n + '번 나왔어요. 다음에는 강도를 한 단계 낮춰 보세요.'));
    } else if (c.close.games) {
      /* 지난 기간보다 접전 승률이 떨어졌는데도 칭찬하던 모순 수정 (bm-v1.72.0)
       * — 2026-11-24 18시 점검: "-33%p 낮아요. 지금처럼 마지막까지 집중하는 게 잘 되고 있어요." */
      var closeDropped = r.closeDiff != null && r.closeDiff <= -5;
      var closeRose = r.closeDiff != null && r.closeDiff >= 5;
      var closeLow = c.close.rate != null && c.close.rate < 50;
      var tail = (closeDropped || closeLow)
        ? '. 마지막 3점은 서브를 낮게, 첫 공은 안전하게 가 보세요.'
        : closeRose
          ? '. 지난 기간보다 접전을 잘 잡고 있어요 — 이 흐름을 이어 가세요.'
          : '. 지금처럼 마지막까지 집중하는 게 잘 되고 있어요.';
      var diffTxt = r.closeDiff == null ? ''
        : ' (' + r.prevPeriodLabel + '보다 ' + Math.abs(r.closeDiff) + '포인트 ' +
          (r.closeDiff > 0 ? '높아요' : r.closeDiff < 0 ? '낮아요' : '그대로예요') + ')';
      out.push('접전(3점차 이내) ' + c.close.games + '경기에서 ' + c.close.wins + '승 ' + c.close.losses + '패' + diffTxt + tail);
    } else if (c.games) {
      out.push('경기 ' + c.games + '경기 ' + (c.rate == null ? '무승부만 있었어요' : '승률 ' + c.rate + '%') +
        '. 다음에 3점차 이내 접전이 나오면 그때 쓴 서브와 첫 공을 한 줄 적어 보세요.');
    } else if (c.sessions) {
      /* 2026-12-15 06:00 점검 — 시간을 안 적은 일지만 있으면 '훈련은 5번 · 0분이에요'가
       *  운동을 하나도 안 한 것처럼 읽혔습니다. 적은 게 없으면 그렇다고 말합니다.
       * 2026-12-20 06:00 점검 — 일부 일지에만 시간을 적었으면 '훈련 2번 · 5분'처럼
       *  한 줄로 뭉치지 않고 몇 번 중 몇 번만 적었는지 나눠 말합니다. */
      if (c.minuteSessions && c.minuteSessions < c.sessions) {
        out.push('훈련은 ' + c.sessions + '번 남겼고, 그중 ' + c.minuteSessions + '번만 운동 시간을 적었어요(' + c.minutes +
          '분). 나머지는 시간 없이 센 거예요. 게임 점수를 같이 남기면 승률과 접전 승률도 볼 수 있어요.');
      } else if (c.minutes) {
        out.push('훈련은 ' + c.sessions + '번 · ' + c.minutes + '분이에요. 게임 점수를 같이 남기면 승률과 접전 승률도 볼 수 있어요.');
      } else {
        out.push('훈련은 ' + c.sessions + '번 남겼어요. 운동 시간(분)을 같이 적으면 분 단위 비교도 같이 볼 수 있어요.');
      }
    }

    /* 3) 유형 맞춤 한 줄 — 이번 기간에 아픈 부위가 있으면 회복 안내로 */
    out.push(roleLine(r.role, top ? top.name : '', !!(rep || (r.pains && r.pains.length))));
    return out.slice(0, 3);
  }

  /* ---------- 화면(HTML) ---------- */
  /* 비교 배지 — 값이 없을 때 왜 비교가 안 되는지까지 적습니다 (bm-v1.100.0)
   *  · 지난 기간엔 경기가 있는데 이번 기간 경기가 0건이면 '첫 기간'이 아니라 '이번 주 경기 없음'
   *  · 반대로 이번엔 있는데 지난 기간이 없으면 '지난주 경기 없음'
   *  · 두 기간 모두 경기가 없을 때만 예전처럼 '첫 기간' */
  function deltaHtml(n, unit, noneText) {
    if (n == null) {
      if (noneText) return '<i class="rpt__d is-flat">' + U.esc(noneText) + '</i>';
      return '<i class="rpt__d is-first">첫 기간</i>';
    }
    if (!n) return '<i class="rpt__d is-flat">변화 없음</i>';
    return '<i class="rpt__d ' + (n > 0 ? 'up' : 'down') + '">' + (n > 0 ? '+' : '') + n + U.esc(unit) + '</i>';
  }

  /* 승률·접전 승률 변화 배지 — 비교할 쪽이 비었으면 그 기간 이름으로 알려 줌 */
  function rateDeltaHtml(curRate, prevRate, r, unit, kind) {
    var curNone = (kind === 'close' && r.current.games) ? '접전 없음' : '경기 없음';
    var prevNone = (kind === 'close' && r.prev.games) ? '접전 없음' : '경기 없음';
    if (curRate == null) {
      return deltaHtml(null, unit, r.prev.sessions ? r.periodLabel + ' ' + curNone : '');
    }
    if (prevRate == null) {
      return deltaHtml(null, unit, r.prev.sessions ? r.prevPeriodLabel + ' ' + prevNone : '');
    }
    return deltaHtml(curRate - prevRate, unit);
  }

  function statCell(value, label, delta) {
    return '<div class="rpt__stat"><strong>' + U.esc(value) + '</strong><span>' + U.esc(label) + '</span>' + delta + '</div>';
  }

  function gamesNote(c) {
    if (!c.games) return '경기 점수를 남기면 승률과 접전 승률이 같이 나와요.';
    var bits = ['전체 ' + c.games + '경기 ' + c.wins + '승 ' + c.losses + '패'];
    if (c.draws) bits[0] += ' ' + c.draws + '무';
    if (c.close.games) bits.push('접전(3점차 이내) ' + c.close.games + '경기 ' + c.close.wins + '승 ' + c.close.losses + '패');
    else bits.push('3점차 이내 접전은 아직 없었어요');
    return bits.join(' · ');
  }

  /* 운동 시간 칸 — 시간을 적지 않은 일지만 있으면 '0분'이 아니라 '미입력'
   *  2026-12-15 06:00 점검 — 컨디션·약점만 체크한 일지 5건일 때 '운동 시간 0분(-95분)'만 떠서
   *  운동을 전혀 안 한 사람처럼 보였습니다. 그건 '0분을 적었다'가 아니라 '시간 칸을 비웠다'입니다. */
  function minutesCell(r) {
    var c = r.current;
    if (c.minutes > 0) return statCell(c.minutes + '분', '운동 시간', deltaHtml(r.minutesDiff, '분'));
    if (!c.sessions) return statCell('0분', '운동 시간', deltaHtml(r.minutesDiff, '분'));
    var prevTxt = r.prev.minutes > 0
      ? r.prevPeriodLabel + ' ' + r.prev.minutes + '분'
      : '비교할 시간 없음';
    return statCell('미입력', '운동 시간', '<i class="rpt__d is-flat">' + U.esc(prevTxt) + '</i>');
  }

  /* 2026-12-30 06:00 점검 ② — 운동 시간 급감(예: -670분)이 왜 생겼는지 한눈에 보이도록
   * 지난 기간에 몇 번 기록했고 합계가 몇 분이었는지 함께 적습니다.
   *  예: '지난달 동기에는 12번 중 10번 기록 · 770분이었어요.' */
  function minutesPrevBit(r) {
    var p = r.prev || {};
    if (!p.sessions) return '';
    if (p.minuteSessions > 0) {
      return ' <span class="rpt__mprev" data-rpt-mprev="1">' + U.esc(r.prevPeriodLabel) + '에는 ' +
        (p.minuteSessions < p.sessions ? p.sessions + '번 중 ' : '') +
        '<b>' + p.minuteSessions + '번</b> 기록 · <b>' + p.minutes + '분</b>이었어요.</span>';
    }
    return ' <span class="rpt__mprev" data-rpt-mprev="1">' + U.esc(r.prevPeriodLabel) +
      '에는 운동 시간을 적은 일지가 없었어요(훈련 <b>' + p.sessions + '번</b>).</span>';
  }

  /* 시간을 적은 일지가 몇 건인지 — 숫자 위에서 바로 알 수 있게 한 줄 */
  function minutesNote(r) {
    var c = r.current;
    var prevBit = minutesPrevBit(r);
    if (!c.sessions) return '';
    if (c.minuteSessions >= c.sessions) {
      if (!prevBit || !r.minutesDiff) return '';
      return '<p class="rpt__note rpt__mnote rpt__mcmp" data-rpt-mnote="all">' +
        U.esc(r.periodLabel) + '은 <b>' + c.sessions + '번</b> 모두 기록 · <b>' + c.minutes + '분</b>이에요.' +
        prevBit + '</p>';
    }
    if (!c.minuteSessions) {
      return '<p class="rpt__note rpt__mnote" data-rpt-mnote="none">' +
        '훈련 <b>' + c.sessions + '번</b> 중 운동 시간을 적은 일지는 없어요 · 시간을 비운 ‘0분’이 아니라 <b>미입력</b>이에요.' +
        prevBit + '</p>';
    }
    return '<p class="rpt__note rpt__mnote" data-rpt-mnote="some">' +
      '훈련 <b>' + c.sessions + '번</b> 중 <b>' + c.minuteSessions + '번</b>만 운동 시간을 적었어요(' + c.minutes +
      '분) · 나머지 ' + (c.sessions - c.minuteSessions) + '번은 시간 없이 센 거예요.' + prevBit + '</p>';
  }

  /* 2026-12-20 06:00 점검 — 리포트 첫 칸(훈련 N회)은 '이번 주/달 전체 기록'을 센 숫자이고,
   *  일지 & AI 메인의 '최근 기록'은 최신 8건만 보여 준다는 차이를 숫자 바로 아래에 적습니다. */
  function scopeNote(r) {
    var c = r.current;
    if (!c.sessions) return '';
    var scope = r.mode === 'month' ? '이번 달' : (r.shift ? '직전 7일' : '최근 7일');
    var hidden = r.hiddenInPeriod || 0;
    return '<p class="rpt__note rpt__mnote rpt__scope" data-rpt-scope="' + r.mode + '">' +
      U.esc(scope) + ' 전체 기록 <b>' + c.sessions + '회</b>를 세었어요' +
      (hidden > 0
        ? ' · 일지 &amp; AI의 ‘최근 기록’은 최신 ' + (r.recentLimit || 8) + '건만 보여서 목록에 안 보이는 <b>' + hidden + '건</b>도 함께 들어가요.'
        : ' · 일지 &amp; AI의 ‘최근 기록’에 보이는 기록도 빠짐없이 들어가요.') +
      '</p>';
  }

  function volumeHtml(r) {
    var c = r.current;
    return '<section class="rpt__sec" data-rpt-sec="volume">' +
      '<h3 class="rpt__h">운동량 &amp; 승률 <small>' + U.esc(r.compareShort || (r.prevPeriodLabel + ' 대비')) + '</small></h3>' +
      '<div class="rpt__stats">' +
      statCell(c.sessions + '회', r.mode === 'month' ? '이번 달 전체 기록' : (r.shift ? '직전 7일 전체 기록' : '최근 7일 전체 기록'), deltaHtml(r.volumeDiff, '회')) +
      minutesCell(r) +
      statCell(c.rate == null ? '—' : c.rate + '%', '전체 승률', rateDeltaHtml(c.rate, r.prev.rate, r, '%p', 'rate')) +
      statCell(c.close.rate == null ? '—' : c.close.rate + '%', '접전 승률', rateDeltaHtml(c.close.rate, r.prev.close.rate, r, '%p', 'close')) +
      '</div>' +
      scopeNote(r) +
      minutesNote(r) +
      '<p class="rpt__note">' + U.esc(gamesNote(c)) + '</p>' +
      /* bm-v1.151.0 — 경기 점수가 없어 승률·접전 승률이 비었을 때, 안내만 남기지 않고
       *  그 자리에서 일지 작성으로 넘어가는 버튼을 둡니다(패널을 닫고 일지 폼으로). */
      (c.games ? '' : '<button type="button" class="btn btn--ghost btn--sm rpt__golog" data-rpt-go-log="1">' +
        UI.icon('edit') + '오늘 일지 남기기</button>') +
      '</section>';
  }

  function weakDiff(it, r) {
    if (!r.prev.sessions) return r.prevPeriodLabel + ' 일지가 없어 비교하지 못했어요';
    if (!it.prev) return r.prevPeriodLabel + '엔 없던 약점이에요';
    if (it.diff < 0) return r.prevPeriodLabel + '보다 ' + Math.abs(it.diff) + '회 줄었어요';
    if (it.diff > 0) return r.prevPeriodLabel + '보다 ' + it.diff + '회 늘었어요';
    return r.prevPeriodLabel + (hasJong(r.prevPeriodLabel) ? '과' : '와') + ' 같아요';
  }

  function weakHtml(r) {
    var head = '<h3 class="rpt__h">가장 자주 뜬 약점 <small>TOP ' + TOP_N + '</small></h3>';
    if (!r.weaknesses.length) {
      return '<section class="rpt__sec" data-rpt-sec="weak">' + head +
        '<p class="rpt__none">약점 기술을 한 칸 남기면 여기에 자주 나온 기술부터 채워져요. 일지의 <b>약점 기술</b>에서 오늘 아쉬웠던 것 하나만 골라도 돼요.</p>' +
        '</section>';
    }
    return '<section class="rpt__sec" data-rpt-sec="weak">' + head +
      '<ul class="rpt__bars">' + r.weaknesses.map(function (it) {
        var w = Math.max(4, Math.min(100, it.share));
        return '<li class="rpt__barrow" data-rpt-weak="' + U.esc(it.name) + '">' +
          '<div class="rpt__bar-top"><b>' + U.esc(it.name) + '</b><span>' + it.n + '회 · ' + it.share + '%</span></div>' +
          '<div class="rpt__bar"><i style="--w:' + w + '%"></i></div>' +
          '<p class="rpt__bar-d">' + U.esc(weakDiff(it, r)) + '</p></li>';
      }).join('') + '</ul></section>';
  }

  function painWarn(r) {
    var rep = r.repeatedPains[0];
    if (!rep) return '';
    var when = r.mode === 'month' ? '이번 달에' : '최근 7일에';
    var tail = r.mode === 'month'
      ? ' 이렇게 반복되면 코트를 하루 쉬고 병원에서 한 번 봐 주세요.'
      : ' 2주 넘게 이어지면 코트를 하루 쉬고 병원에서 한 번 봐 주세요.';
    return '<div class="rpt__warn" data-rpt-warn="' + U.esc(rep.name) + '"><b>주의</b>' +
      '<p>' + U.esc(iga(rep.name)) + ' ' + when + ' ' + rep.n + '번 나왔어요.' + U.esc(tail) + '</p>' +
      (PAIN_TIP[rep.name] ? '<p class="rpt__warn-s">' + U.esc(PAIN_TIP[rep.name]) + '</p>' : '') +
      '</div>';
  }

  function painHtml(r) {
    var head = '<h3 class="rpt__h">반복된 통증 부위 <small>' + U.esc(r.periodLabel) + '</small></h3>';
    if (!r.pains.length) {
      return '<section class="rpt__sec" data-rpt-sec="pain">' + head +
        '<p class="rpt__none">' + U.esc(r.periodLabel) + '에는 아픈 부위가 없었어요. 좋아요.</p></section>';
    }
    return '<section class="rpt__sec" data-rpt-sec="pain">' + head +
      '<div class="rpt__chips">' + r.pains.map(function (p) {
        return '<span class="rpt__chip' + (p.n >= 2 ? ' is-warn' : '') + '">' + U.esc(p.name) +
          ' <b>' + p.n + '번</b></span>';
      }).join('') + '</div>' + painWarn(r) + '</section>';
  }

  function nextHtml(r) {
    return '<section class="rpt__sec" data-rpt-sec="next">' +
      '<h3 class="rpt__h">' + U.esc(r.nextLabel) + '에 이렇게 <small>맞춤 방향</small></h3>' +
      '<ol class="rpt__next">' + r.direction.map(function (line) {
        return '<li>' + U.esc(line) + '</li>';
      }).join('') + '</ol></section>';
  }

  /* 2026-12-28 점심 점검 ③ — 직전 7일 요약 카드
   *  · 최근 7일은 비었지만 직전 7일에 일지가 있을 때, 숫자·약점·통증을 한눈에 먼저 보여 줍니다. */
  function prevSummaryHtml(r) {
    var p = r.prev;
    var mins = p.minutes > 0 ? p.minutes + '분' : '미입력';
    var weak = (r.prevWeaknesses || [])[0];
    var pain = (r.prevPains || []).filter(function (x) { return x.n > 0; })[0];
    var bits = [];
    if (weak) bits.push('가장 자주 뜬 약점 ' + weak.name + ' ' + weak.n + '번(' + weak.share + '%)');
    if (pain) bits.push('아픈 부위 ' + pain.name + ' ' + pain.n + '번');
    if (!bits.length) bits.push(p.games ? '경기 ' + p.games + '경기 기록' : '약점 · 통증 기록은 없었어요');
    return '<section class="rpt__sec rpt__prevsum" data-rpt-prevsum="1">' +
      '<h3 class="rpt__h">직전 7일 요약 <small>' + U.esc(shortOf(r.prevFrom) + ' ~ ' + shortOf(r.prevTo)) + '</small></h3>' +
      '<div class="rpt__stats">' +
        statCell(p.sessions + '회', '일지', '<i class="rpt__d is-flat">' + U.esc(r.prevPeriodLabel) + '</i>') +
        statCell(mins, '운동 시간', '<i class="rpt__d is-flat">' + (p.minuteSessions ? p.minuteSessions + '건 입력' : '시간 입력 없음') + '</i>') +
        statCell(p.rate == null ? '—' : p.rate + '%', '전체 승률', '<i class="rpt__d is-flat">' + p.games + '경기</i>') +
        statCell(p.close.rate == null ? '—' : p.close.rate + '%', '접전 승률', '<i class="rpt__d is-flat">' + p.close.games + '경기</i>') +
      '</div>' +
      '<p class="rpt__note">' + U.esc(bits.join(' · ')) + '</p>' +
      '</section>';
  }

  /* 빈 주간 + 직전 7일 기록 있음 — [직전 7일 보기] 전환 버튼과 직전 주간 요약을 바로 */
  function prevEmptyHtml(r) {
    var sub = r.prevPeriodLabel + '에는 일지 ' + r.prev.sessions + '건을 남겼어요. 그 주 기록으로 바로 볼 수 있어요.';
    var acts = '<div class="empty__acts rpt__emptyacts">' +
      '<button type="button" class="btn btn--primary" data-rpt-shift="1">' + UI.icon('chart') + '직전 7일 보기</button>' +
      '<button type="button" class="btn btn--ghost" data-rpt-go-log="1">일지 쓰러 가기</button>' +
      '</div>';
    return '<div class="rpt__empty rpt__empty--prev" data-rpt-empty="1" data-rpt-can-prev="1">' +
      UI.emptyState('chart', '최근 7일에는 일지가 없어요', sub, acts) +
      '</div>' + prevSummaryHtml(r);
  }

  function emptyHtml(r) {
    /* 주간인데 최근 7일만 비었고 직전 7일에 일지가 있으면 직전 주간 요약과 전환 버튼부터 */
    if (r.mode === 'week' && r.prev.sessions > 0) return prevEmptyHtml(r);
    var sub = r.prev.sessions
      ? r.prevPeriodLabel + '에는 일지 ' + r.prev.sessions + '건을 남겼어요. 이번엔 아직 비어 있어요.'
      : '오늘 일지를 저장하면 운동량 · 승률 · 약점이 한 번에 정리돼요.';
    var act = '<button type="button" class="btn btn--primary mt12" data-rpt-go-log="1">일지 쓰러 가기</button>';
    return '<div class="rpt__empty" data-rpt-empty="1">' +
      UI.emptyState('chart', '일지를 1건 이상 남기면 리포트가 채워져요', sub, act) +
      '</div>';
  }

  /* 직전 7일 보기(shift=1) 중임을 알리고 최근 7일로 돌아가는 버튼 */
  function shiftBar(r) {
    return '<div class="rpt__shiftbar" data-rpt-shiftbar="1">' +
      '<p><b>직전 7일</b> 리포트를 보고 있어요<span>' + U.esc(shortOf(r.from) + ' ~ ' + shortOf(r.to)) + '</span></p>' +
      '<button type="button" class="btn btn--ghost btn--sm" data-rpt-shift="0">최근 7일 보기</button>' +
      '</div>';
  }

  /* 2026-12-22 저녁 점검 ① — 리포트 '주간' 탭(최근 7일)과 일지 & AI의 '주간 약점 챌린지'(달력 주 월~일)는
   *  세는 기간이 다릅니다. 두 숫자가 어긋나 보이지 않게 기간이 다르다고 이 자리에서 한 번 알려 줍니다. */
  function challengeNote(r) {
    if (!r || r.mode !== 'week') return '';
    return '<p class="rpt__note rpt__cal" data-rpt-calnote="week">일지 &amp; AI의 <b>주간 약점 챌린지</b>는 달력 주(월~일)' +
      (r.calendarWeekText ? ' ' + U.esc(r.calendarWeekText) : '') +
      ' 기준이라, 이 리포트의 <b>최근 7일</b>과는 세는 기간이 달라요.</p>';
  }

  function bodyHtml(r) {
    if (!r) return '';
    if (r.empty) return emptyHtml(r);
    return '<p class="rpt__range"><b>' + U.esc(r.rangeText) + '</b><span>' + U.esc(r.compareText) + '</span></p>' +
      (r.shift ? shiftBar(r) : challengeNote(r)) +
      actionsHtml(r) +
      volumeHtml(r) + weakHtml(r) + painHtml(r) + nextHtml(r) +
      '<p class="rpt__foot">일지에 남긴 기록만 세었어요. 같은 기간이면 언제 열어도 같은 숫자가 나와요.</p>';
  }

  /* ---------- 결과 글로 복사 · 이미지로 저장/공유 (2026-12-15 06:00 점검) ----------
   *  리포트를 봐도 카톡·코치에게 보낼 길이 없어 화면을 캡처해야 했습니다.
   *  · [글로 복사] = 지금 보이는 숫자·약점·방향을 그대로 글자로
   *  · [이미지 저장·공유] = 같은 내용을 4:5 PNG 로 그려 저장하거나 공유창에 올립니다
   *    (공유카드의 saveOrShare 를 그대로 씁니다 — 폰 안에서만 그려지고 서버로 보내지 않습니다) */
  function pctText(v) { return v == null ? '—' : v + '%'; }

  function textOf(r) {
    if (!r || r.empty) return '';
    var c = r.current;
    var out = [];
    out.push('🏸 셔틀릭스 ' + r.modeLabel + ' 리포트');
    out.push(r.rangeText);
    out.push('');
    out.push('· 훈련 ' + c.sessions + '번 · 운동 시간 ' + (c.minutes > 0 ? c.minutes + '분' : '미입력'));
    if (c.minuteSessions > 0 && c.minuteSessions < c.sessions) {
      out.push('  (' + c.sessions + '번 중 ' + c.minuteSessions + '번만 운동 시간을 적었어요)');
    }
    out.push('· 전체 승률 ' + pctText(c.rate) + ' · 접전 승률 ' + pctText(c.close.rate));
    if (c.games) out.push('  (' + gamesNote(c) + ')');
    if (r.weaknesses.length) {
      out.push('');
      out.push('가장 자주 뜬 약점');
      r.weaknesses.forEach(function (w, i) {
        out.push('  ' + (i + 1) + '. ' + w.name + ' ' + w.n + '번 (' + w.share + '%)');
      });
    }
    if (r.pains.length) {
      out.push('');
      out.push('아픈 부위: ' + r.pains.map(function (p) { return p.name + ' ' + p.n + '번'; }).join(' · '));
    }
    if (r.direction.length) {
      out.push('');
      out.push(r.nextLabel + ' 방향');
      r.direction.forEach(function (line, i) { out.push('  ' + (i + 1) + '. ' + line); });
    }
    out.push('');
    out.push('셔틀릭스 · 일지에 남긴 기록만 세었어요');
    return out.join('\n');
  }

  function legacyCopy(text) {
    try {
      var ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.left = '-9999px';
      ta.style.top = '0';
      document.body.appendChild(ta);
      var ok = false;
      ta.select();
      try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
      document.body.removeChild(ta);
      return !!ok;
    } catch (e2) { return false; }
  }

  function copyText(text) {
    return new Promise(function (resolve) {
      if (!text) { resolve(false); return; }
      var nav = typeof navigator !== 'undefined' ? navigator : null;
      var clip = nav && nav.clipboard;
      if (clip && clip.writeText) {
        try {
          clip.writeText(text).then(function () { resolve(true); })
            .catch(function () { resolve(legacyCopy(text)); });
          return;
        } catch (e) { /* 아래 예전 길로 */ }
      }
      resolve(legacyCopy(text));
    });
  }

  /* PNG 4:5 (1080×1350) — 화면과 같은 숫자·문장만 그립니다
   *  · 두 번 그립니다: 한 번은 자만 재고(paint=false), 빈 공간만큼 본문을 내려 균형을 맞춘 뒤(paint=true)
   *    실제로 찍습니다. 인스타 피드 4:5 는 크기 고정이라, 내용이 적은 주는 아래가 크게 비어
   *    보이던 것을 본문을 가운데로 옮겨 메웁니다. */
  function pngCanvas(r) {
    if (!r || r.empty || !hasDom) return null;
    var cv = document.createElement('canvas');
    cv.width = 1080; cv.height = 1350;
    var g = cv.getContext && cv.getContext('2d');
    if (!g) return null;
    var c = r.current;
    var W = 1080, H = 1350, pad = 84;
    var ACCENT = '#c6f24e';
    var MID = 'rgba(255,255,255,.55)';

    var bg = g.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, '#12160f');
    bg.addColorStop(1, '#0a0d09');
    g.fillStyle = bg;
    g.fillRect(0, 0, W, H);

    function font(size, weight) { g.font = (weight || 700) + ' ' + size + 'px -apple-system, system-ui, "Apple SD Gothic Neo", sans-serif'; }
    function wrap(text, maxW) {
      var words = String(text || '').split(' '), lines = [], cur = '';
      words.forEach(function (w) {
        var next = cur ? cur + ' ' + w : w;
        if (g.measureText(next).width > maxW && cur) { lines.push(cur); cur = w; } else { cur = next; }
      });
      if (cur) lines.push(cur);
      return lines;
    }

    /* 머리 — 앱 이름 · 기간 · 비교 한 줄 (본문과 달리 항상 맨 위에 고정) */
    var hy = 120;
    g.fillStyle = ACCENT;
    font(30, 900);
    g.fillText('셔틀릭스', pad, hy);
    g.fillStyle = MID;
    font(26, 700);
    g.fillText(r.modeLabel + ' 리포트', pad + 168, hy);
    hy += 74;
    g.fillStyle = '#ffffff';
    font(50, 900);
    g.fillText(r.rangeText, pad, hy);
    hy += 44;
    g.fillStyle = 'rgba(255,255,255,.5)';
    font(23, 600);
    g.fillText(r.compareText, pad, hy);

    var top = hy + 54;            /* 본문이 시작되는 자리 */
    var footY = H - 78;
    var cw = (W - pad * 2 - 22) / 2, ch = 132;
    var cells = [
      { v: c.sessions + '번', l: '훈련' },
      { v: c.minutes > 0 ? c.minutes + '분' : '미입력', l: '운동 시간' },
      { v: pctText(c.rate), l: '전체 승률' },
      { v: pctText(c.close.rate), l: '접전 승률' }
    ];

    /* 본문 한 벌 — paint=false 면 자만 재고 아무것도 찍지 않습니다 */
    function body(startY, paint) {
      var y = startY;
      cells.forEach(function (it, i) {
        var x = pad + (i % 2) * (cw + 22);
        var yy = y + Math.floor(i / 2) * (ch + 18);
        if (paint) {
          g.fillStyle = 'rgba(255,255,255,.06)';
          roundRect(g, x, yy, cw, ch, 26);
          g.fill();
          g.fillStyle = '#ffffff';
          font(48, 900);
          g.fillText(it.v, x + 28, yy + 70);
          g.fillStyle = MID;
          font(23, 700);
          g.fillText(it.l, x + 28, yy + 106);
        }
      });
      y += ch * 2 + 18 + 54;

      /* 1) 약점 */
      if (r.weaknesses.length) {
        if (paint) {
          g.fillStyle = ACCENT;
          font(26, 800);
          g.fillText('가장 자주 뜬 약점', pad, y);
        }
        y += 54;
        r.weaknesses.forEach(function (w) {
          if (paint) {
            g.fillStyle = '#ffffff';
            font(33, 800);
            g.fillText(w.name, pad, y);
            g.fillStyle = MID;
            font(26, 700);
            var tail = w.n + '번 · ' + w.share + '%';
            g.fillText(tail, W - pad - g.measureText(tail).width, y);
          }
          y += 26;
          if (paint) {
            g.fillStyle = 'rgba(255,255,255,.12)';
            roundRect(g, pad, y, W - pad * 2, 13, 6);
            g.fill();
            g.fillStyle = ACCENT;
            roundRect(g, pad, y, Math.max(20, (W - pad * 2) * Math.min(100, w.share) / 100), 13, 6);
            g.fill();
          }
          y += 50;
        });
      }

      /* 2) 아픈 부위 — 있으면 약점 바로 아래 한 줄 */
      if (r.pains.length) {
        var painLine = '아픈 부위  ' + r.pains.map(function (p) { return p.name + ' ' + p.n + '번'; }).join(' · ');
        font(26, 700);
        if (paint) {
          g.fillStyle = 'rgba(255,255,255,.82)';
          g.fillText(painLine, pad, y);
        }
        y += 52;
      }

      /* 3) 다음 방향 — 최대 3줄 */
      if (r.direction.length) {
        y += 22;
        if (paint) {
          g.fillStyle = ACCENT;
          font(26, 800);
          g.fillText(r.nextLabel + ' 방향', pad, y);
        }
        y += 50;
        r.direction.slice(0, 3).forEach(function (line) {
          font(28, 600);
          wrap(line, W - pad * 2).forEach(function (t) {
            if (y > footY - 40) return;
            if (paint) {
              g.fillStyle = 'rgba(255,255,255,.92)';
              g.fillText(t, pad, y);
            }
            y += 42;
          });
          y += 12;
        });
      }
      return y;
    }

    var endY = body(top, false);
    /* 내용이 짧은 주는 남는 자리만큼 본문을 내려 위·아래 균형을 맞춥니다(최대 220px) */
    var free = (footY - 60) - endY;
    var shift = free > 40 ? Math.min(220, Math.round(free / 2)) : 0;
    body(top + shift, true);

    g.fillStyle = 'rgba(255,255,255,.4)';
    font(22, 600);
    g.fillText('일지에 남긴 기록만 세었어요', pad, footY);
    g.fillStyle = ACCENT;
    font(22, 800);
    g.fillText('셔틀릭스', W - pad - g.measureText('셔틀릭스').width, footY);
    return cv;
  }

  function roundRect(g, x, y, w, h, r) {
    var rr = Math.min(r, w / 2, h / 2);
    g.beginPath();
    g.moveTo(x + rr, y);
    g.arcTo(x + w, y, x + w, y + h, rr);
    g.arcTo(x + w, y + h, x, y + h, rr);
    g.arcTo(x, y + h, x, y, rr);
    g.arcTo(x, y, x + w, y, rr);
    g.closePath();
  }

  function actionsHtml(r) {
    if (!r || r.empty) return '';
    return '<div class="rpt__acts" data-rpt-acts>' +
      '<button type="button" class="btn btn--ghost btn--sm rpt__act" data-rpt-copy="1">' +
      UI.icon('doc') + '<span>결과 글로 복사</span></button>' +
      '<button type="button" class="btn btn--ghost btn--sm rpt__act" data-rpt-share="1">' +
      UI.icon('send') + '<span>이미지 저장 · 공유</span></button>' +
      '</div>';
  }

  /* 글로 복사 — 권한이 막혔거나 예전 웹뷰면 글자 그대로 고르게 해 줍니다 */
  function doCopy(r) {
    var text = textOf(r);
    if (!text) return;
    copyText(text).then(function (ok) {
      if (ok) { if (UI.toast) UI.toast('리포트를 글로 복사했어요 · 카톡·메모에 붙여 넣어 보세요'); return; }
      if (UI.toast) UI.toast('복사가 막혔어요 · 화면을 길게 눌러 골라 주세요');
    });
  }

  /* 이미지 저장·공유 — 공유카드의 저장·공유 길을 그대로 씁니다 */
  function doShareImage(r, btn) {
    var cv = pngCanvas(r);
    var saveOrShare = BM.sharecard && BM.sharecard.saveOrShare;
    if (!cv || typeof saveOrShare !== 'function') { doCopy(r); return; }
    var label = btn ? btn.querySelector('span') : null;
    var was = label ? label.textContent : '';
    if (btn) btn.disabled = true;
    if (label) label.textContent = '만드는 중…';
    var done = function (res) {
      if (btn) btn.disabled = false;
      if (label) label.textContent = was;
      if (!res || !res.ok) { if (UI.toast) UI.toast('이미지를 만들지 못했어요 · 잠시 뒤 다시 눌러 주세요'); return; }
      if (res.canceled) return;
      if (UI.toast) UI.toast(res.shared ? '공유창에 올렸어요' : '이미지를 저장했어요 · 갤러리에서 확인하세요');
    };
    var name = '셔틀릭스-' + r.modeLabel + '-리포트.png';
    try {
      Promise.resolve(saveOrShare(cv, { name: name, title: '셔틀릭스 ' + r.modeLabel + ' 리포트' }))
        .then(done).catch(function () { done({ ok: false }); });
    } catch (e) { done({ ok: false }); }
  }

  /* 일지 & AI · MY에 놓는 입구 한 줄
   *  bm-v1.120.0 — MY의 다른 입구(인스타 공유 카드)와 같은 높이·같은 결로:
   *   왼쪽 아이콘 타일 + 제목/설명 + 오른쪽 화살표 */
  function entryHtml() {
    return '<button type="button" class="rptbtn" data-act="open-report" aria-haspopup="dialog">' +
      '<span class="rptbtn__ico" aria-hidden="true">📊</span>' +
      '<span class="rptbtn__t"><b>주간·월간 상세 리포트 보기</b>' +
      '<small>최근 7일 vs 직전 7일 · 승률 · 약점 · 통증 · 다음 방향</small></span>' +
      UI.icon('arrow', 'rptbtn__car') + '</button>';
  }

  /* ---------- 전체화면 패널 (DOM) ---------- */
  var panelEl = null;
  var panel = { mode: 'week', shift: 0, data: null, onGoLog: null };

  function shellHtml() {
    return '' +
      '<div class="bgp__backdrop" data-rpt-close="1"></div>' +
      '<div class="bgp__panel" role="dialog" aria-modal="true" aria-label="주간·월간 상세 리포트">' +
      '<div class="bgp__head"><h2>📊 주간·월간 상세 리포트</h2>' +
      '<button type="button" class="iconbtn" data-rpt-close="1" aria-label="닫기">' + UI.icon('close') + '</button></div>' +
      '<div class="bgp__tabs" role="tablist" aria-label="리포트 기간">' +
      '<button type="button" class="bgp__tab" role="tab" data-rpt-tab="week" aria-selected="false">주간</button>' +
      '<button type="button" class="bgp__tab" role="tab" data-rpt-tab="month" aria-selected="false">월간</button>' +
      '</div>' +
      '<div class="bgp__body rpt" data-rpt-body></div>' +
      '</div>';
  }

  function paint() {
    if (!panelEl || !panel.data) return;
    var body = panelEl.querySelector('[data-rpt-body]');
    var r = build(panel.data.records, {
      mode: panel.mode, shift: panel.mode === 'week' ? (panel.shift || 0) : 0,
      now: panel.data.now, role: panel.data.role, level: panel.data.level
    });
    panel.r = r;   /* [글로 복사]·[이미지] 단추가 지금 보이는 숫자를 그대로 쓰도록 */
    if (body) {
      body.setAttribute('data-rpt-mode', r.mode);
      body.innerHTML = bodyHtml(r);
      body.scrollTop = 0;
    }
    Array.prototype.forEach.call(panelEl.querySelectorAll('[data-rpt-tab]'), function (b) {
      var on = b.getAttribute('data-rpt-tab') === panel.mode;
      b.classList.toggle('is-on', on);
      b.setAttribute('aria-selected', on ? 'true' : 'false');
    });
  }

  function close() {
    if (!hasDom || !panelEl) return;
    var node = panelEl;
    panelEl = null;
    if (typeof window !== 'undefined' && window.removeEventListener) window.removeEventListener('popstate', onPop);
    node.classList.remove('is-on');
    if (document.body) document.body.classList.remove('no-scroll');
    setTimeout(function () { if (node.parentNode) node.parentNode.removeChild(node); }, 220);
    if (BM.ui && BM.ui.overlay) BM.ui.overlay.close();
  }

  /* 뒤로 가기: 패널만 닫고 앱은 나가지 않습니다 */
  function onPop() {
    if (!panelEl) return;
    panelEl = null;
    var node = document.getElementById('reportPanel');
    if (node) {
      node.classList.remove('is-on');
      if (document.body) document.body.classList.remove('no-scroll');
      setTimeout(function () { if (node.parentNode) node.parentNode.removeChild(node); }, 220);
    }
    if (typeof window !== 'undefined' && window.removeEventListener) window.removeEventListener('popstate', onPop);
    if (BM.ui && BM.ui.overlay) BM.ui.overlay.close();
  }

  function onClick(ev) {
    if (ev.target.closest('[data-rpt-close]')) {
      ev.preventDefault();
      close();
      return;
    }
    var tab = ev.target.closest('[data-rpt-tab]');
    if (tab) {
      ev.preventDefault();
      var next = tab.getAttribute('data-rpt-tab') === 'month' ? 'month' : 'week';
      if (next === panel.mode) return;
      panel.mode = next;
      panel.shift = 0;               /* 탭을 바꾸면 다시 최근 7일/이번 달부터 */
      paint();
      if (BM.ui && BM.ui.haptic) BM.ui.haptic(6);
      return;
    }
    /* 2026-12-28 점심 점검 ③ — [직전 7일 보기] / [최근 7일 보기] 전환 */
    var shiftBtn = ev.target.closest('[data-rpt-shift]');
    if (shiftBtn) {
      ev.preventDefault();
      var wantShift = shiftBtn.getAttribute('data-rpt-shift') === '1' ? 1 : 0;
      if (panel.mode === 'week' && panel.shift !== wantShift) {
        panel.shift = wantShift;
        paint();
        if (BM.ui && BM.ui.haptic) BM.ui.haptic(6);
      }
      return;
    }
    if (ev.target.closest('[data-rpt-go-log]')) {
      ev.preventDefault();
      var go = panel.onGoLog;
      close();
      if (typeof go === 'function') go();
      return;
    }
    /* 2026-12-15 06:00 점검 — 결과 글로 복사 · 이미지로 저장/공유 */
    var copyBtn = ev.target.closest('[data-rpt-copy]');
    if (copyBtn) {
      ev.preventDefault();
      if (BM.ui && BM.ui.haptic) BM.ui.haptic(6);
      doCopy(panel.r);
      return;
    }
    var shareBtn = ev.target.closest('[data-rpt-share]');
    if (shareBtn) {
      ev.preventDefault();
      if (BM.ui && BM.ui.haptic) BM.ui.haptic(8);
      doShareImage(panel.r, shareBtn);
      return;
    }
  }

  function open(opts) {
    if (!hasDom) return null;
    opts = opts || {};
    panel.mode = opts.mode === 'month' ? 'month' : 'week';
    panel.shift = (panel.mode === 'week' && opts.shift === 1) ? 1 : 0;
    panel.data = {
      records: opts.records || [],
      role: opts.role || '',
      level: opts.level || '',
      now: opts.now || null
    };
    panel.onGoLog = typeof opts.onGoLog === 'function' ? opts.onGoLog : null;
    if (!panelEl) {
      var node = document.createElement('div');
      node.id = 'reportPanel';
      node.className = 'bgp rptp';
      node.innerHTML = shellHtml();
      document.body.appendChild(node);
      document.body.classList.add('no-scroll');
      panelEl = node;
      node.addEventListener('click', onClick);
      if (typeof window !== 'undefined' && window.addEventListener) window.addEventListener('popstate', onPop);
      if (BM.ui && BM.ui.overlay) BM.ui.overlay.open();
      if (typeof requestAnimationFrame === 'function') requestAnimationFrame(function () { node.classList.add('is-on'); });
      else node.classList.add('is-on');
    }
    paint();
    return panelEl;
  }

  /* 화면 쪽에서 한 줄로 여는 길 — ctx만 넘기면 됩니다 */
  function openFrom(ctx, mode, opts) {
    var st = (ctx && ctx.store && ctx.store.state) || {};
    return open({
      mode: mode || 'week',
      shift: (opts && opts.shift === 1) ? 1 : 0,
      records: (st.data && st.data.records) || [],
      role: D.roleOf(st.me || {}),
      level: (st.me && st.me.level) || '',
      onGoLog: function () {
        if (!ctx || !ctx.actions || !ctx.actions.setTab) return;
        /* 일지 탭으로만 보내면 화면 맨 위(요약)에 서서 다시 스크롤해야 합니다.
         *  저장 폼까지 데려다주고 첫 입력칸에 커서를 둡니다.
         *  패널을 닫으면 겹침 기록(history)을 한 칸 되돌리는데, 그 되돌림이 주소(#/my)를
         *  다시 칠하기 전에 탭을 바꾸면 도로 MY 로 돌아가므로 잠깐 기다렸다 옮깁니다. */
        var tries = 0;
        var goForm = function () {
          tries++;
          var form = document.querySelector('[data-form="log"]');
          if (!form) { if (tries < 4) setTimeout(goForm, 150); return; }   /* 화면이 아직 그려지는 중 */
          if (form.scrollIntoView) {
            try { form.scrollIntoView({ block: 'start', behavior: 'smooth' }); }
            catch (e) { form.scrollIntoView(); }
          }
          /* 부드럽게 내려간 뒤에 첫 입력칸(날짜)에 커서를 둡니다 */
          setTimeout(function () {
            var first = form.querySelector('[data-field="minutes"], [data-field="cond"], input, textarea');
            if (first && first.focus) { try { first.focus({ preventScroll: true }); } catch (e) { /* 구형 브라우저 */ } }
          }, 320);
        };
        setTimeout(function () {
          ctx.actions.setTab('log');
          setTimeout(goForm, 120);
        }, 140);
      }
    });
  }

  BM.report = {
    build: build, period: period, aggregate: aggregate, direction: direction,
    bodyHtml: bodyHtml, entryHtml: entryHtml, shellHtml: shellHtml, actionsHtml: actionsHtml,
    textOf: textOf, pngCanvas: pngCanvas, copyText: copyText, minutesNote: minutesNote,
    open: open, openFrom: openFrom, close: close,
    isOpen: function () { return !!panelEl; },
    _panel: function () { return panel; },
    PAIN_TIP: PAIN_TIP, PAIN_NEXT: PAIN_NEXT, CLOSE_MARGIN: CLOSE_MARGIN, TOP_N: TOP_N
  };
})(typeof globalThis !== 'undefined' ? globalThis : this);
