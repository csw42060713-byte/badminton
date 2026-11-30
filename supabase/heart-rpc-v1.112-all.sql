/* ============================================================
 * heart-rpc-v1.112-all.sql — bm-v1.112.0
 *
 *   ① bm_racket_price — 🪙 '매트 실버' 프레임 1종의 하트 가격 추가 (3 ❤)
 *      · 무광 알루미늄 프레임이라 3D 는 금속 거울 반사 대신 은은한 무광 질감(finish:'matte')으로 그립니다.
 *      · 나머지 품목 가격은 v1.108 과 똑같습니다(앱 84품목 + 신규 1 = 85품목).
 *   ② 아래 ②~는 v1.108 파일 그대로입니다(최상위 7종 · v1.106 9종 · heart_balance 잔액 보정).
 *      — 이 파일 하나만 Supabase SQL Editor 에 붙여 넣어 실행하면 됩니다(여러 번 실행해도 안전).
 *
 *   [v1.108 원문] bm_racket_price — 👑 카테고리별 1위 '최상위 레전드' 7종의 하트 가격 추가
 *      · 프레임  셀레스티얼 오팔(celestia)      7 ❤
 *      · 거트    스타라이트 프리즘(starlight)    4 ❤
 *      · 그립    로열 오로라(royalaurora)        4 ❤
 *      · 스텐실  스타 크라운(starcrown)          4 ❤
 *      · 참      프리즘 코멧(comet)              6 ❤
 *      · 효과    셀레스티얼 프리즘(celestial)    6 ❤
 *      · 모션    프리즘 크라운 스핀(prismspin)   7 ❤
 *   ② bm-v1.106.0 의 파츠·임팩트 9종 가격과
 *      bm-v1.105 의 heart_balance 잔액 보정(매칭 '수락' 2하트)을 그대로 포함합니다.
 *
 *   앱(js/racketcustom.js)의 heart 값과 이 표가 1:1로 같아야 합니다 —
 *   test/v1108.test.js · test/v192.test.js 가 둘을 대조합니다.
 *
 *   Supabase SQL Editor 에 한 번 붙여 넣고 실행하면 됩니다(여러 번 실행해도 안전).
 *
 * ------------------------------------------------------------
 * ① 왜 잔액이 2하트씩 어긋났나
 *
 *   앱은 받은 사람이 '수락'을 누르면 요청 행에 직접 UPDATE 하지 못합니다
 *   (요청 행은 신청자 소유 · anon 은 UPDATE 권한이 없습니다).
 *   대신 받은 사람 이름으로 '수정' 행 한 줄을 신청자 주소에 붙이고
 *   payload.match 에 요청 행 ID, payload.cells.소셜글 에 { status:'수락', charged:2 } 를 적습니다
 *   (js/api.js matchReplyCells · js/store.js respondMatch).
 *
 *   앱은 그 '수정' 행을 원래 매칭신청 행에 겹쳐 읽어 하트 2개를 빼지만,
 *   서버 heart_balance(v1.75~v1.99)는 **매칭신청 행의 win='수락'** 만 보았습니다.
 *   원래 행의 win 은 서버에서 끝까지 '대기'라서, 매칭이 성사될 때마다
 *   서버 잔액만 2하트씩 높게 남았습니다.
 *      → 앱: 하트 1개 · 서버: 하트 3개  (매칭 1건당 2하트 차이)
 *      → 서버 잔액으로 검사하는 heart_spend('match')·구경·선물이 앱 화면과 다르게 판정됨
 *
 *   이제 heart_balance 가 '수락 응답(수정 행)'도 함께 세어 앱 원장과 같은 숫자를 냅니다.
 *    · 응답 행의 주인(p.user_key)이 그 요청의 상대(r.target)일 때만 인정합니다
 *      (신청자가 자기 요청을 '수락'으로 적어 차감을 피할 수 없습니다 — 앱 matchReplyCells 와 같은 규칙).
 *    · 요청 행이 실제로 win='수락' 으로 바뀐 경우(예전 경로)는 아래 기존 항이 세므로 두 번 빼지 않습니다.
 *    · 같은 요청에 응답 행이 여러 개면 가장 마지막 것만 셉니다(distinct on).
 *
 *   안 깨지는 것
 *    · 출석·광고·선물·꾸미기·후기 좋아요·연속 보너스 계산은 v1.99 그대로입니다.
 *    · '후기하트' 하루 3개 규칙과 INSERT 지킴이는 이 파일에서 건드리지 않습니다.
 *    · 앱(기기 저장·시트 브리지 폴백)은 이 SQL 과 무관하게 예전처럼 동작합니다.
 * ============================================================ */


/* ------------------------------------------------------------
 * 0) 도우미 — 이 파일만 실행해도 돌아가게 함께 둡니다(v1.75 와 같은 정의)
 * ------------------------------------------------------------ */
create or replace function public.bm_int(p text, p_def int)
returns int language plpgsql immutable set search_path = public as $$
begin
  begin
    return coalesce(nullif(btrim(coalesce(p, '')), ''), p_def::text)::numeric::int;
  exception when others then
    return p_def;
  end;
end;
$$;

create or replace function public.bm_streak_bonus(p_run int)
returns int language sql immutable set search_path = public as $$
  select case when p_run >= 30 then 5 else 0 end
       + case when p_run >= 14 then 3 else 0 end
       + case when p_run >= 7  then 2 else 0 end
       + case when p_run >= 3  then 1 else 0 end
       + case when p_run >= 28 then 3 * (p_run / 14 - 1) else 0 end;
$$;

create or replace function public.bm_kst_day(p_ts timestamptz)
returns text language sql immutable set search_path = public as $$
  select to_char((p_ts at time zone 'Asia/Seoul')::date, 'YYYY-MM-DD');
$$;

create or replace function public.bm_row_day(p_date text, p_created timestamptz)
returns text language sql immutable set search_path = public as $$
  select coalesce(
    nullif(btrim(substr(coalesce(p_date, ''), 1, 10)), ''),
    public.bm_kst_day(coalesce(p_created, now()))
  );
$$;

/* 글자 → jsonb (잘못된 JSON 이면 빈 객체) — 응답 행의 소셜글 칸을 안전하게 읽습니다 */
create or replace function public.bm_json(p_text text)
returns jsonb language plpgsql immutable set search_path = public as $$
begin
  if p_text is null or btrim(p_text) = '' then return '{}'::jsonb; end if;
  begin
    return p_text::jsonb;
  exception when others then
    return '{}'::jsonb;
  end;
end;
$$;


/* ------------------------------------------------------------
 * 1) 라켓 파츠 가격표 — v1.95 목록 + 스텐실 '챔피언 스타' + v1.106 새 파츠 + v1.108 최상위 7종
 *    (앱 js/racketcustom.js 의 파츠·가격과 1:1)
 * ------------------------------------------------------------ */
create or replace function public.bm_racket_price(p_target text)
returns int language sql immutable set search_path = public as $$
  select case btrim(coalesce(p_target, ''))
    -- 프레임(테두리)
    when 'frame:matte'    then 0
    when 'frame:carbon'   then 2
    when 'frame:white'    then 2
    when 'frame:navy'     then 3
    when 'frame:red'      then 3
    when 'frame:onyx'     then 4
    when 'frame:gold'     then 4
    when 'frame:ice'      then 3
    when 'frame:emerald'  then 3
    when 'frame:violet'   then 3
    when 'frame:rose'     then 3
    when 'frame:teal'     then 4   -- bm-v1.106.0 딥 틸 티탄
    when 'frame:copper'   then 3   -- bm-v1.106.0 코퍼 브론즈
    when 'frame:silver'   then 3   -- bm-v1.112.0 매트 실버 (무광 알루미늄)
    when 'frame:celestia' then 7   -- bm-v1.108.0 👑 셀레스티얼 오팔 (최상위)
    -- 거트(스트링)
    when 'string:lime'    then 0
    when 'string:white'   then 1
    when 'string:gold'    then 2
    when 'string:cobalt'  then 2
    when 'string:pink'    then 2
    when 'string:crimson' then 2
    when 'string:black'   then 2
    when 'string:ice'     then 2
    when 'string:violet'  then 2
    when 'string:emerald' then 2
    when 'string:aqua'    then 2   -- bm-v1.106.0 아쿠아
    when 'string:copper'  then 2   -- bm-v1.106.0 코퍼
    when 'string:starlight' then 4 -- bm-v1.108.0 👑 스타라이트 프리즘 (최상위)
    -- 그립
    when 'grip:black'     then 0
    when 'grip:neon'      then 1
    when 'grip:mint'      then 1
    when 'grip:coral'     then 2
    when 'grip:purple'    then 2
    when 'grip:towel'     then 3
    when 'grip:twotone'   then 3
    when 'grip:gold'      then 2
    when 'grip:crimson'   then 2
    when 'grip:ice'       then 2
    when 'grip:emerald'   then 2
    when 'grip:violet'    then 3
    when 'grip:rose'      then 2
    when 'grip:white'     then 1
    when 'grip:sunset'    then 2
    when 'grip:aqua'      then 2   -- bm-v1.106.0 아쿠아
    when 'grip:copper'    then 2   -- bm-v1.106.0 코퍼
    when 'grip:royalaurora' then 4 -- bm-v1.108.0 👑 로열 오로라 (최상위)
    -- 스텐실
    when 'stencil:none'   then 0
    when 'stencil:x'      then 2
    when 'stencil:bolt'   then 2
    when 'stencil:crown'  then 3
    when 'stencil:shuttle' then 2
    when 'stencil:star'   then 3   -- bm-v1.105.0 챔피언 스타
    when 'stencil:starcrown' then 4 -- bm-v1.108.0 👑 스타 크라운 (최상위)
    -- 참
    when 'charm:none'     then 0
    when 'charm:medal'    then 3
    when 'charm:attend30' then 2
    when 'charm:streak'   then 2
    when 'charm:ace'      then 5
    when 'charm:pearl'    then 3   -- bm-v1.106.0 심해 진주
    when 'charm:comet'    then 6   -- bm-v1.108.0 👑 프리즘 코멧 (최상위)
    -- 효과(연출 · 임팩트)
    when 'effect:none'    then 0
    when 'effect:speed'   then 2
    when 'effect:spark'   then 3
    when 'effect:blaze'   then 3
    when 'effect:prism'   then 5
    when 'effect:fire'    then 2
    when 'effect:ice'     then 3
    when 'effect:thunder' then 3
    when 'effect:goldbolt' then 3
    when 'effect:void'    then 3
    when 'effect:wind'    then 3
    when 'effect:blossom' then 3
    when 'effect:snow'    then 3
    when 'effect:aurora'  then 3
    when 'effect:riptide' then 3   -- bm-v1.106.0 아쿠아 리플
    when 'effect:ember'   then 3   -- bm-v1.106.0 용암 균열
    when 'effect:celestial' then 6 -- bm-v1.108.0 👑 셀레스티얼 프리즘 (최상위)
    -- 모션(3D 라켓 감상 연출)
    when 'motion:twist'    then 1
    when 'motion:showcase' then 2
    when 'motion:flip'     then 3
    when 'motion:prismspin' then 7  -- bm-v1.108.0 👑 프리즘 크라운 스핀 (최상위)
    -- 바디(모델)
    when 'body:power77'   then 0
    when 'body:aero'      then 2
    when 'body:control'   then 3
    when 'body:smash'     then 5
    else null
  end;
$$;


/* ------------------------------------------------------------
 * 2) heart_balance — 앱 원장(js/domain.js heartLedger)과 같은 식
 *    v1.99 + ① 매칭 '수락 응답(수정 행)' 차감
 * ------------------------------------------------------------ */
create or replace function public.heart_balance(p_key text)
returns int language plpgsql stable security definer set search_path = public as $$
declare
  v int := 0;
begin
  if p_key is null or btrim(p_key) = '' then return 0; end if;

  select
    3
    -- 적립
    + coalesce((select sum(greatest(coalesce(likes, 0), 0)) from public.app_records
                 where type = '출석하트' and user_key = p_key), 0)
    + coalesce((select sum(greatest(coalesce(likes, 0), 0)) from public.app_records
                 where type = '광고하트' and user_key = p_key), 0)
    -- 오늘의 하트 부스트: 광고가 있는 날마다 +1 (그날 첫 광고)
    + coalesce((select count(distinct public.bm_row_day(date, created_at)) from public.app_records
                 where type = '광고하트' and user_key = p_key), 0)
    + coalesce((select sum(greatest(coalesce(likes, 0), 0)) from public.app_records
                 where type = '하트합치기' and user_key = p_key), 0)
    + coalesce((select sum(greatest(coalesce(likes, 0), 0)) from public.app_records
                 where type = '선물하트' and target = p_key), 0)
    -- 내 체육관 후기에 다른 사람이 누른 좋아요 (v1.99 · 사람·글당 1회 · 하루 3개)
    + coalesce((
        select count(*) from (
          select row_number() over (
                   partition by public.bm_row_day(u.date, u.created_at)
                   order by u.created_at, u.id) as rn
            from (
              select distinct on (r.user_key, coalesce(r.team, ''))
                     r.id, r.date, r.created_at
                from public.app_records r
               where r.type = '후기하트'
                 and r.target = p_key
                 and coalesce(r.user_key, '') <> ''
                 and r.user_key <> p_key
                 and coalesce(r.likes, 0) > 0
               order by r.user_key, coalesce(r.team, ''), r.created_at asc, r.id asc
            ) u
        ) c
        where c.rn <= 3
      ), 0)
    -- 사용
    - coalesce((select sum(greatest(coalesce(likes, 0), 0)) from public.app_records
                 where type = '선물하트' and user_key = p_key), 0)
    - coalesce((select sum(greatest(coalesce(likes, 0), 0)) from public.app_records
                 where type = '내하트사용' and user_key = p_key), 0)
    - coalesce((select sum(greatest(coalesce(likes, 0), 0)) from public.app_records
                 where type = '꾸미기구매' and user_key = p_key), 0)
    -- 매칭 성사 차감 ⓐ 요청 행이 직접 '수락' 으로 바뀐 경우(예전 경로)
    - coalesce((
        select sum(least(
                 public.bm_int(payload ->> 'heartCost', 2),
                 greatest(0, public.bm_int(payload ->> 'charged', public.bm_int(payload ->> 'heartCost', 2)))
               ))
        from public.app_records
        where type = '매칭신청' and user_key = p_key
          and coalesce(win, '') = '수락'
          and coalesce(payload ->> 'payOn', '') = 'accept'
      ), 0)
    -- 매칭 성사 차감 ⓑ 받은 사람이 '수락' 응답(수정 행)으로 알려 온 경우 (bm-v1.105.0)
    --   · 응답 행 주인 = 그 요청의 상대(r.target)일 때만 인정
    --   · 요청 행이 이미 win='수락' 이면 ⓐ 가 세므로 건너뜁니다
    - coalesce((
        select sum(least(y.cost, greatest(0, y.charged)))
        from (
          select distinct on (x.rid)
                 x.rid,
                 public.bm_int(x.body ->> 'heartCost', 2) as cost,
                 public.bm_int(x.body ->> 'charged', public.bm_int(x.body ->> 'heartCost', 2)) as charged
            from (
              select coalesce(nullif(p.payload ->> 'match', ''), p.target) as rid,
                     p.user_key as author,
                     p.created_at,
                     public.bm_json(p.payload -> 'cells' ->> '소셜글') as body,
                     coalesce(
                       public.bm_json(p.payload -> 'cells' ->> '소셜글') ->> 'status',
                       p.payload -> 'cells' ->> '승패', '') as status
                from public.app_records p
               where p.type = '수정'
                 and p.target is not null
                 and p.target <> ''
            ) x
            join public.app_records r
              on r.id = x.rid and r.type = '매칭신청' and r.user_key = p_key
           where coalesce(r.win, '') <> '수락'
             and x.author = r.target
             and x.status = '수락'
             and coalesce(x.body ->> 'payOn', '') = 'accept'
           order by x.rid, x.created_at desc
        ) y
      ), 0)
    -- 연속 출석 보너스 (날짜 연속에서 매번 다시 셉니다 — 행에 따로 저장하지 않음)
    + coalesce((
        select sum(public.bm_streak_bonus(run_len))
        from (
          select count(*)::int as run_len
          from (
            select day, (day::date - (row_number() over (order by day))::int) as grp
            from (
              select distinct public.bm_row_day(date, created_at) as day
              from public.app_records
              where type = '출석하트' and user_key = p_key
            ) d
          ) s
          group by grp
        ) r
      ), 0)
  into v;

  return v;
end;
$$;

revoke all on function public.heart_balance(text) from public;
grant execute on function public.heart_balance(text) to authenticated;


/* ------------------------------------------------------------
 * 3) 확인 — 눈으로 보기 (주석이라 실행해도 아무것도 바뀌지 않습니다)
 *    필요하면 복사해서 실행하세요.
 * ------------------------------------------------------------
 *   -- 내 잔액(서버)과 앱 화면 잔액이 같은지
 *   select public.heart_balance(user_key) as balance from public.app_users limit 5;
 *
 *   -- 매칭 수락 응답(수정 행)이 남아 있는지
 *   select id, user_key, target, payload ->> 'match' as req, payload -> 'cells' ->> '승패' as st
 *     from public.app_records
 *    where type = '수정' and coalesce(payload ->> 'match', '') <> ''
 *    order by created_at desc limit 10;
 *
 *   -- 새 스텐실 가격
 *   select public.bm_racket_price('stencil:star') as star_price;   -- 3
 * ------------------------------------------------------------ */
