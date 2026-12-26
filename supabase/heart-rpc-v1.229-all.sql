/* ============================================================
 * heart-rpc-v1.229-all.sql — bm-v1.229.0
 *
 *   ① bm_racket_price — 새 스텐실 1종의 하트 가격 추가
 *      · 스텐실 바이올렛 크레스트(violet_crest) 2 ❤  (레어 · 바이올렛 방패 #4a3aa8 + 연보라 실버 #ede8ff V자 날개 아크)
 *      · 앱(js/racketcustom.js) 기준 109품목(파츠 105 + 바디 4 · 파츠 105 안에 모션 5 포함) —
 *        이 표와 1:1로 같습니다. 이번 파일에서 셔틀릭스 커스텀 파츠 109품목을 채웁니다.
 *   ② 아래 ②~는 v1.226 파일 그대로입니다(에메랄드 타월 그립 · 에메랄드 윙 참 · 크림슨 타월 그립 · 크림슨 윙 참 ·
 *      크림슨 크레스트 스텐실 · 크림슨 카본 프레임 · 코발트 윙 참 · 코발트 크레스트 스텐실 · 코발트 카본 프레임 ·
 *      코발트 타월 그립 · 에메랄드 나노 거트 · 에메랄드 윙 참(wing_tag) · 포레스트 카본 프레임 · 민트 쿠션 그립 ·
 *      네온 오렌지 거트 · 깃털 아크 스텐실 · 플레어 백스핀 모션 · 번개 태그 참 · 스피드 윙 스텐실 · 티타늄 그레이 거트 ·
 *      최상위 7종 · v1.106 9종 · heart_balance 잔액 보정).
 *      이 파일 하나만 Supabase SQL Editor 에 붙여 넣어 실행하면 됩니다(여러 번 실행해도 안전).
 *
 *   [v1.226 원문] bm_racket_price — 새 그립 에메랄드 타월(emerald_towel) 2 ❤ 추가
 *   [v1.221 원문] bm_racket_price — 새 참 에메랄드 윙(emerald_wing) 2 ❤ 추가
 *   [v1.218 원문] bm_racket_price — 새 그립 크림슨 타월(crimson_towel) 2 ❤ 추가
 *   [v1.214 원문] bm_racket_price — 새 참 크림슨 윙(crimson_wing) 2 ❤ 추가
 *   [v1.208 원문] bm_racket_price — 새 스텐실 크림슨 크레스트(crimson_crest) 2 ❤ 추가
 *   [v1.204 원문] bm_racket_price — 새 프레임 크림슨 카본(crimson_carbon) 3 ❤ 추가
 *   [v1.201 원문] bm_racket_price — 새 참 코발트 윙(cobalt_wing) 2 ❤ 추가
 *   [v1.199 원문] bm_racket_price — 새 스텐실 코발트 크레스트(cobalt_crest) 2 ❤ 추가
 *   [v1.196 원문] bm_racket_price — 새 프레임 코발트 카본(cobalt_carbon) 3 ❤ 추가
 *   [v1.192 원문] bm_racket_price — 새 그립 코발트 타월(cobalt_towel) 2 ❤ 추가
 *   [v1.188 원문] bm_racket_price — 새 스트링 에메랄드 나노(emerald_nano) 2 ❤ 추가
 *   [v1.178 원문] bm_racket_price — 새 스텐실 에메랄드 크레스트(emerald_crest) 2 ❤ 추가
 *   [v1.174 원문] bm_racket_price — 새 참 에메랄드 윙(wing_tag) 2 ❤ 추가
 *
 *   [v1.170 원문] bm_racket_price — 프레임 포레스트 카본(forest) 2 ❤ 추가
 *   [v1.164 원문] bm_racket_price — 그립 민트 쿠션(mintcushion) 2 ❤ 추가
 *   [v1.158 원문] bm_racket_price — 거트 네온 오렌지(orange) 2 ❤ 추가
 *   [v1.154 원문] bm_racket_price — 스텐실 깃털 아크(feather) 2 ❤ 추가
 *   [v1.149 원문] bm_racket_price — 모션 플레어 백스핀(flare) 2 ❤ 추가
 *   [v1.146 원문] bm_racket_price — 참 번개 태그(bolt_tag) 2 ❤ 추가
 *   [v1.142 원문] bm_racket_price — 스텐실 스피드 윙(wing) 2 ❤ 추가
 *   [v1.119 원문] bm_racket_price — 네온 투톤 그립(2 ❤) · 골드 셔틀 참(3 ❤) 추가
 *   [v1.112 원문] bm_racket_price — 🪙 '매트 실버' 프레임 1종의 하트 가격 추가 (3 ❤)
 *   [v1.108 원문] bm_racket_price — 👑 카테고리별 1위 '최상위 레전드' 7종의 하트 가격 추가
 *
 *   앱(js/racketcustom.js)의 heart 값과 이 표가 1:1로 같아야 합니다 —
 *   test/ux1226-0900.test.js · test/ux1225-0900.test.js · test/ux1224-1600.test.js · test/ux1224-1200.test.js ·
 *   test/ux1224-0900.test.js · test/ux1223-0900.test.js · test/ux1222-0900.test.js · test/ux1221-0900.test.js ·
 *   test/ux1220-0900.test.js · test/ux1219-0900.test.js · test/v1199.test.js 가 이번 109품목을 대조합니다.
 *   test/ux1217-0900.test.js · test/ux1216-0900.test.js · test/v1188.test.js · test/ux1213-0900.test.js ·
 *   test/v1174.test.js · test/v1170.test.js · test/v1163.test.js · test/v1158.test.js · test/v1154.test.js ·
 *   test/v1149.test.js · test/v1139.test.js · test/v1119.test.js 가 둘을 대조합니다.
 *   109품목 = 앱 PARTS·BODIES 전부이며, 이 파일은 rev 열을 따로 적지 않고 key 하나로만 잇습니다.
 *
 *   Supabase SQL Editor 에 한 번 붙여 넣고 실행하면 됩니다(여러 번 실행해도 안전).
 * ============================================================ */ /* ------------------------------------------------------------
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
 * 1) 라켓 파츠 가격표 — v1.95 목록 + v1.106 새 파츠 + v1.108 최상위 7종 + v1.112 매트 실버 + v1.119 2종 + v1.139 티타늄 그레이 + v1.142 스피드 윙 + v1.145 번개 태그 + v1.149 플레어 백스핀 + v1.158 네온 오렌지 + v1.164 민트 쿠션 + v1.170 포레스트 카본 + v1.174 에메랄드 윙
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
    when 'frame:forest'   then 2   -- bm-v1.170.0 포레스트 카본 (짙은 숲빛 무광 카본)
    when 'frame:cobalt_carbon' then 3 -- bm-v1.196.0 코발트 카본 (짙은 코발트 무광 카본 · 100품목)
    when 'frame:crimson_carbon' then 3 -- bm-v1.204.0 크림슨 카본 (짙은 크림슨 무광 카본 · 103품목)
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
    when 'string:titanium' then 2   -- bm-v1.139.0 티타늄 그레이 (메탈릭 은회색 고반발 거트)
    when 'string:orange'  then 2   -- bm-v1.158.0 네온 오렌지 (형광 오렌지 고반발 스트링)
    when 'string:emerald_nano' then 2 -- bm-v1.188.0 에메랄드 나노 (짙은 에메랄드 고반발 나노 거트)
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
    when 'grip:neon2tone' then 2   -- bm-v1.119.0 네온 투톤 (대각선 두 색)
    when 'grip:mintcushion' then 2 -- bm-v1.164.0 민트 쿠션 (말랑한 민트 논슬립 오버그립)
    when 'grip:cobalt_towel' then 2 -- bm-v1.192.0 코발트 타월 (딥 코발트 타월 오버그립)
    when 'grip:crimson_towel' then 2 -- bm-v1.218.0 크림슨 타월 (딥 크림슨 타월 오버그립)
    when 'grip:emerald_towel' then 2 -- bm-v1.226.0 에메랄드 타월 (딥 에메랄드 타월 오버그립)
    -- 스텐실
    when 'stencil:none'   then 0
    when 'stencil:x'      then 2
    when 'stencil:bolt'   then 2
    when 'stencil:crown'  then 3
    when 'stencil:shuttle' then 2
    when 'stencil:wing'   then 2   -- bm-v1.142.0 스피드 윙 (은빛·금빛 날개 마크)
    when 'stencil:feather' then 2  -- bm-v1.154.0 깃털 아크 (화이트·라임 깃털 곡선 마크)
    when 'stencil:star'   then 3   -- bm-v1.105.0 챔피언 스타
    when 'stencil:starcrown' then 4 -- bm-v1.108.0 👑 스타 크라운 (최상위)
    when 'stencil:emerald_crest' then 2 -- bm-v1.178.0 에메랄드 크레스트 (에메랄드 방패 + 화이트 V자 날개 아크)
    when 'stencil:cobalt_crest' then 2 -- bm-v1.199.0 코발트 크레스트 (코발트 방패 + 아이스 실버 V자 날개 아크)
    when 'stencil:crimson_crest' then 2 -- bm-v1.208.0 크림슨 크레스트 (크림슨 방패 + 핑크 실버 V자 날개 아크)
    when 'stencil:violet_crest' then 2 -- bm-v1.229.0 바이올렛 크레스트 (바이올렛 방패 + 연보라 실버 V자 날개 아크)
    -- 참
    when 'charm:none'     then 0
    when 'charm:medal'    then 3
    when 'charm:attend30' then 2
    when 'charm:streak'   then 2
    when 'charm:ace'      then 5
    when 'charm:pearl'    then 3   -- bm-v1.106.0 심해 진주
    when 'charm:comet'    then 6   -- bm-v1.108.0 👑 프리즘 코멧 (최상위)
    when 'charm:goldshuttle' then 3 -- bm-v1.119.0 골드 셔틀 참 (흔들리는 금빛 셔틀콕)
    when 'charm:bolt_tag' then 2    -- bm-v1.145.0 번개 태그 (골드 태그 + 라임 번개)
    when 'charm:wing_tag' then 2    -- bm-v1.174.0 에메랄드 윙 (에메랄드 태그 + 화이트 깃털 날개)
    when 'charm:cobalt_wing' then 2 -- bm-v1.201.0 코발트 윙 (코발트 태그 + 아이스 실버 깃털 날개)
    when 'charm:crimson_wing' then 2 -- bm-v1.214.0 크림슨 윙 (크림슨 태그 + 핑크 실버 깃털 날개)
    when 'charm:emerald_wing' then 2 -- bm-v1.221.0 에메랄드 윙 (에메랄드 태그 + 화이트 깃털 날개)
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
    when 'motion:flare'    then 2  -- bm-v1.149.0 플레어 백스핀 (뒤로 젖혔다 백핸드 스핀)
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
 *   select public.bm_racket_price('stencil:violet_crest') as violet_crest_price;   -- 2
 *   -- 지난 새 그립 가격
 *   select public.bm_racket_price('grip:emerald_towel') as emerald_towel_price;   -- 2
 *   -- 지난 새 참 가격
 *   select public.bm_racket_price('charm:emerald_wing') as emerald_wing_price;   -- 2
 *   select public.bm_racket_price('charm:crimson_wing') as crimson_wing_price;   -- 2
 *   -- 지난 새 스텐실 가격
 *   select public.bm_racket_price('stencil:crimson_crest') as crimson_crest_price;   -- 2
 *   select public.bm_racket_price('frame:crimson_carbon') as crimson_carbon_price;   -- 3
 *   select public.bm_racket_price('charm:cobalt_wing') as cobalt_wing_price;   -- 2
 *   select public.bm_racket_price('stencil:cobalt_crest') as cobalt_crest_price;   -- 2
 *   select public.bm_racket_price('stencil:emerald_crest') as crest_price;   -- 2
 *   select public.bm_racket_price('stencil:feather') as feather_price;   -- 2
 * ------------------------------------------------------------ */
