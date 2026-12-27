/* ============================================================
 * ai.js — 규칙 기반 '배드민턴 AI' 분석기
 * 입력: 최근 기록/경기, 오늘 작성한 일지
 * 출력: 점수·진단·추천드릴·맞춤처방·이번 주 루틴·급수 플랜·전술 노트
 * 추천드릴/맞춤처방의 JSON 모양은 기존 시트와 100% 호환됩니다.
 *   추천드릴: {"drills":[{name, level, method, sets, point}]}
 *   맞춤처방: {"rehab":[...], "stretch":[...], "mental":[...], "warmup":[...]}
 * 순수 함수라서 같은 입력이면 항상 같은 결과가 나옵니다.
 *
 * 급수(normalizeGrade)는 domain.js와 같은 7단계를 씁니다.
 *   자강 > 선수부 > A조 > B조 > C조 > D조 > 초심
 * 예전 값(초보용/일반부/상급)도 자동으로 맞춰 줍니다.
 *
 * ── 근거로 삼은 공식·학술 자료 (블로그·예능·비공식 요약 제외) ──
 * [BWF1] Badminton World Federation, <Badminton Coach Education Coaches' Manual Level 1>,
 *        2nd ed., 2017 — Module 6(무브먼트 사이클·스플릿스텝·런지), Module 8(단식/복식/혼합복식 전술).
 *        https://development.bwfbadminton.com/wp-content/uploads/2017/12/bwf_coach_education_coaches_manual_l1-2nd-edition-midres.pdf
 * [BWF2] BWF Development, Coach Education Level 1 개요(무료 교재·영상).
 *        https://development.bwfbadminton.com/coaches/level-1
 * [BE1]  Badminton England, Coaching Resource(SECTION 5) — 복식 포메이션(전후·좌우), 채널 어택.
 *        https://images.gc.badmintonenglandservices.co.uk/ed390d50-7aaf-11f0-9c36-1577a1c24d46.pdf
 * [KISS] 한국스포츠정책과학원(구 체육과학연구원) [체육지도자 훈련지도서] 배드민턴 — 기술·전술·체력 훈련 지도.
 *        https://www.sports.re.kr/front/board/bs/boardList.do?board_seq=37&keyKind3=101&menu_seq=682
 * [KIM13] 김동문 외, <국가대표 배드민턴 선수들의 운동상해 조사연구>, 한국웰니스학회지 8(2), 2013
 *        — 허리 18.2%·발목 17.4%·무릎 14.7%·어깨 14.1%, 과훈련 60%·준비운동 부족 17.8%.
 * [JEON24] Jeon J-W, Lim S-T, Cho J-H, <Designing and Conducting an Injury Study in Amateur
 *        Badminton Players>, Applied Sciences 14(12):5194, 2024 — 국내 동호인 504명, 허리·발목·무릎·어깨.
 * [SHAH25] Shaharudin M.I. et al., <Characteristics of injuries among elite badminton players:
 *        a systematic review>, PubMed 41332252, 2025 — 하지 54~71%, 건병증·염좌가 흔함.
 * [BMJ25] <Systematic review on badminton injuries: incidence, characteristics and risk factors>,
 *        BMJ Open Sport & Exercise Medicine 11(1):e002127, 2025 — 1,000시간당 1~4건, 과사용 25~74%,
 *        부상의 40%가 직전 주 훈련부하 10% 이상 급증과 연관(Piggott & Newton) → 주간 부하 급증 경계.
 * [MARC24] Marchena-Rodríguez A. et al., <Aetiology, epidemiology and treatment of musculoskeletal
 *        injuries in badminton players: a systematic review and meta-analysis>, Res Sports Med, 2024
 *        (DOI: 10.1080/15438627.2024.2351964) — 28편·2,435명. 하체 부상 52.15%, 염좌 36.06%.
 * [PHOM25] Phomsoupha M., Tran A., Guermont H., <A prospective randomised controlled trial investigating
 *        the impact of a musculoskeletal injury prevention warm-up program for youth badminton (PreventiBad)>,
 *        J Sports Sci 43(5):440-447, 2025 (DOI: 10.1080/02640414.2025.2461931) — 유소년 273명, 8주 클러스터 RCT.
 *        대조군 4.07건/1,000시간 → 중재군 1.23건, IRR 0.30(95%CI 0.12~0.75) = 부상 70% 감소.
 * [PENG25] Pengked K., Hareebin Y., Tawanwongsri W., Manunyanon S., <Badminton-related musculoskeletal injuries
 *        in senior players: Epidemiology and preventive strategies for common injuries>,
 *        Electron J Gen Med 22(1):em629, 2025 (DOI: 10.29333/ejgm/15917) — 성인 254명.
 *        우세측 무릎 51.1%·발목 36.3%·어깨/쇄골 25.5%, 발목 염좌 23.5%, 슬개건병증 20.3%.
 *        방향 전환에서 발목 염좌·무릎 부상이 많고, 준비운동 빈도와 부상 빈도는 역상관(ρ = -0.273, p < 0.001).
 * [ALC09] Alcock A., Cable N.T., <A comparison of singles and doubles badminton: heart rate response, player
 *        profiles and game characteristics>, Int J Perform Anal Sport 9(2):228-237, 2009
 *        (DOI: 10.1080/24748668.2009.11868479) — 단식 평균/최고 심박 88.8%/96.8% vs 복식 75.5%/89.0% HRmax,
 *        게임당 스텝 593.8 vs 314.5보, 랠리 5.0초·휴식 8.1 vs 9.7초.
 * [HOFF24] Hoffmann D., Brinkschulte M., Vogt T., <Match characteristics of women's and men's singles and doubles
 *        events in elite badminton>, Int J Perform Anal Sport, 2024 (DOI: 10.1080/24748668.2024.2386830) —
 *        2018 세계선수권 5종목. 남자복식·혼합복식이 가장 짧은 랠리(평균 5.6~6.7초)·가장 높은 타구 빈도,
 *        여자복식이 가장 긴 랠리(평균 약 10.1초)·가장 높은 실제 경기시간 비율.
 * [SANT25] Santiano F., Ison S., Emmerson J., Colyer S., <Using markerless motion analysis to quantify sex and
 *        discipline differences in external mechanical work during badminton match play>,
 *        J Sports Sci 43(12):1158-1166, 2025 (DOI: 10.1080/02640414.2025.2489863) — 체중 보정 외부 기계적
 *        작업량·파워가 단식에서 복식보다 큼(ES 0.44 / 0.47, 최상위급 남자 선수 ES 0.88).
 * [VRI16] Vriend I. et al., <Neuromuscular training is effective to prevent ankle sprains…>,
 *        JISAKOS 2016 — 신경근 훈련으로 발목 염좌 위험 40% 감소(RR 0.60).
 * [EHS24] Ehsani F. et al., <…subacromial impingement syndrome…>, J Sport Rehabil, 2024 —
 *        회전근개 점진 저항운동 주3회 6주가 견봉하 거리·통증 개선.
 * [YOUNG05] Young M.A. et al., <Eccentric decline squat protocol…>, Br J Sports Med, 2005 —
 *        슬개건병증 25° decline squat 3×15회 하루 2회 12주.
 * [HEALTHY21] <Efficacy of heel lifts versus calf muscle eccentric exercise for mid-portion Achilles
 *        tendinopathy (HEALTHY)>, Br J Sports Med 55(9), 2021 — Alfredson 3×15 하루 2회 12주.
 * [SILVA23] Silva R.S. et al., <Patellar Tendon Load Progression during Rehabilitation Exercises>,
 *        Med Sci Sports Exerc, 2023 — 슬개건 하중 3단계(step-up < lunge < decline squat).
 * [TRAV19] Travers M.J. et al., <Efficacy of heavy eccentric calf training…>, PubMed 30636702, 2019.
 * [NA24]  나경민·조은혜, <세계 배드민턴 남자복식경기의 승자 예측모형 탐색: 의사결정나무분석 적용>,
 *        한국체육학회지 63(3):147-156, 2024 (KCI) — BWF 국제대회 남자복식 100경기(233세트).
 *        승패 예측 변인: 랠리후반 득점·랠리전반 득점·서브실점·서브득점·선제공격 실점·리시브 실점.
 *        랠리후반 득점 12.5점 이상이면 75.9% 승리, 이하이면 72.4% 패배.
 * [PHOM15] Phomsoupha M., Laffaye G., <The Science of Badminton: Game Characteristics, Anthropometry,
 *        Physiology, Visual Fitness and Biomechanics>, Sports Med 45(4):473-495, 2015 —
 *        랠리 약 7초·휴식 약 15초(랠리:휴식 ≈ 1:2), 실질 경기시간 약 31%.
 * [PHOM20] Phomsoupha M., Laffaye G., <Injuries in badminton: A review>, Science & Sports 35:189-199, 2020
 *        (DOI: 10.1016/j.scispo.2020.01.002) — 부상이 훈련 후반(48%)에 가장 많고, 피로로 힘·고유수용감각이
 *        떨어질 때 늘어남. 하체 부상이 가장 많지만 결론에서 '몸통(trunk)이 하체 부상 예방에 기여하므로
 *        이 부위에 따로 주목해야 한다'고 짚습니다 → 몸통 코어 카드의 근거.
 * [LEE05] 이종하, <배드민턴 손상과 재활(Badminton Injuries and Rehabilitation)>, 대한의학회지(JKMA)
 *        48(10):946-956, 2005 (DOI: 10.5124/jkma.2005.48.10.946) — 배드민턴에서 반복되는 '척추의 순간적인
 *        과신전' 동작이 척추용해증(분절 과운동성)의 흔한 원인이고, 그 요통은 운동 후반에 피로해지면
 *        심해집니다. 재활의 핵심은 과운동성 분절을 안정화하는 운동이며, 허리에 대한 수기치료·유연성 운동·
 *        스트레칭은 피하도록 적고 있습니다 → '허리 아픈 날은 뒤로 젖히는 스트레칭 대신 몸통 버티기'의 근거.
 * [PHOM20P] Phomsoupha M., Jeuvrey J., Laffaye G., <Radio-ulnar pronation vs forearm extension:
 *        which the best to reach the maximal badminton racket velocity?>, Human Sport Medicine
 *        20(2):99-107, 2020 (DOI: 10.14529/hsm200212) — 숙련 8명·초심 14명, Vicon V8i 250Hz.  ※ 같은 해 부상 리뷰가
 *        [PHOM20]이라 이 논문은 [PHOM20P](Pronation)로 구분합니다.
 *        전완 회내가 팔꿈치 펴기보다 라켓 헤드 속도 +16%, 가속도 +8%, 끝점 최대 각속도 +70%.
 *        회내 시 각속도 2,430°/s vs 팔꿈치 펴기 912.3±334.3°/s(회내가 +61% 이상).
 *        최대 헤드 속도는 숙련자 회내 33.9±5.8 m/s, 초심자 팔꿈치 펴기 20.9±4.8 m/s(차이 39%).
 *        숙련자는 최대 가속에 더 빨리 도달(+31% 펴기 · +54% 회내), 회내 때 쓸어가는 각도 +25%.
 * [GABB16] Gabbett T.J., <The training-injury prevention paradox: should athletes be training smarter
 *        and harder?>, Br J Sports Med 50:273-280, 2016 — 급성(1주):만성(4주 평균) 부하 비율
 *        0.8~1.3을 낮은 위험 구간, 1.5 이상 급증을 위험 구간으로 제시(모니터링 참고값).
 * [SHIS25] Shishido H., Nishijima T., <Characteristics of split-step skills of the world's top athletes
 *        in badminton>, PLoS ONE 20(1):e0316632, 2025 (DOI: 10.1371/journal.pone.0316632) —
 *        2023 BWF 세계선수권 남자단식 1~4위 선수(VITI·NARA·PRAN)의 7경기 영상 분석.
 *        스플릿 스텝 반응시간(상대 타구 → 한 발이 땅에서 떨어질 때까지) 0.24~0.25초,
 *        스탠스 폭은 신장의 0.51~0.52배(약 50%), 스플릿 스텝 위치는 베이스 중앙에서 42~55cm
 *        (선수별 중앙값 거리)에 모였습니다. 상대 타구가 상대의 백핸드 후위(LR)에 많을수록
 *        체공 시간이 길어져 베이스 복귀와 스플릿 스텝 준비가 안정적이었습니다(NARA가 LR 비중 유의하게 높음).
 * [HA10]  하태권·김홍기·구해모·박종철, <2008년 베이징올림픽 대비 배드민턴 남자복식 서비스 및
 *        서비스리시브 경기내용 분석>, 체육과학연구 21(1):947-955, 2010 (DOI: 10.24985/kjss.2010.21.1.947)
 *        — 2007·2008 세계선수권·2008 전영오픈 8강 이상, 국가대표 남자복식 2조(A조·B조) 각 4경기.
 *        서브는 몸쪽 67%(A조)·70%(B조), 직선 22%·20%, 대각 11%·10% → 서브 실점 23%·25%.
 *        리시브 기술은 숏 드라이브 46%·38%, 드라이브 21%·34%, 헤어핀 28%·15%(드롭 0%).
 *        두 조 모두 서브 코스와 리시브 구질의 다양화가 필요하다고 결론.
 * [ROB20] Roberts J.W., Keen B., Kawycz S., <Anticipation of badminton serves during naturalistic match-play:
 *        a case for the post-performance analysis of perceptual-cognitive skills>, J Sports Med Phys Fitness, 2020
 *        (PubMed 31933340 · DOI: 10.23736/s0022-4707.19.09540-9) — 숙련 8명·미숙련 8명의 실제 경기 리턴오브서브
 *        각 10개를 프레임 단위로 분석. 첫 반응이 시작된 시점(중앙값)이 숙련 184ms(약 0.18초)·미숙련 322ms였고
 *        (p < 0.01), 첫 반응 선택 정확도도 숙련 10개 중 9개·미숙련 6개로 차이가 났습니다.
 *        → 리시브 첫발 0.18초 카드의 근거(목표 시점·방향 먼저 읽기)로 씁니다.
 * [GUER23] Guermont H., Mittelheisser G., Reboursière E., Gauthier A., Drigny J., <Shoulder muscle imbalance
 *        as a risk factor for shoulder injury in elite badminton players: A prospective study>,
 *        Phys Ther Sport 61:149-155, 2023 (DOI: 10.1016/j.ptsp.2023.04.002) — 엘리트 19명(19.4±4.8세) 38주 추적,
 *        42%가 우세측 주요 어깨 부상(SSI). 사전검사 GIRD > 14°(OR 36.14), FR240 < 0.69(OR 28.0)이 예측 인자.
 * [CEJ22] Cejudo A., <Risk Factors for, and Prediction of, Shoulder Pain in Young Badminton Players>,
 *        IJERPH 19(20):13095, 2022 (DOI: 10.3390/ijerph192013095) — U-17 45명 12개월 추적, 47.4%가 어깨 통증.
 *        내회전 ROM 55° 이하 = 1년 내 어깨 통증 확률 81%(민감도 75.0%, 특이도 83.3%).
 * [DU20] Du Y., Fan Y., <Changes in the Kinematic and Kinetic Characteristics of Lunge Footwork during the
 *        Fatiguing Process>, Appl Sci 10(23):8703, 2020 (DOI: 10.3390/app10238703) — 대학 남자 15명.
 *        피로 후 고관절·무릎·발목의 시상면 초기접촉각·최대각·모멘트·파워·최대각 도달시간 모두 감소,
 *        무릎이 특히 심함(p < 0.001). 서론: 하지 부상이 전체의 43~86%, 부상은 경기·훈련 후반에 몰림.
 * [VAL18] Valldecabres R., de Benito A.M., Littler G., Richards J., <An exploration of the effect of
 *        proprioceptive knee bracing on biomechanics during a badminton lunge to the net…>, PeerJ 6:e6033,
 *        2018 (DOI: 10.7717/peerj.6033) — 숙련 16명. 백핸드 네트 런지가 포핸드보다 무릎 내회전 속도·
 *        신전 모멘트가 커 위험 요인이 많음(포핸드는 굴곡 각이 큼). 피로 후 시상면 각속도·모멘트 감소.
 * [BARR16] Barreira J., Chiminazzo J.G.C., Fernandes P.T., <Analysis of point difference established by winners
 *        and losers in games of badminton>, Int J Perform Anal Sport 16(2):687-694, 2016
 *        (DOI: 10.1080/24748668.2016.11868916) — 2015 세계선수권 남자단식 136게임(59경기).
 *        경기를 0~7점·8~14점·15~21점 세 구간으로 나눠 최대 점수차를 봄.
 *        1구간에서 한 번도 앞서지 못한 선수의 78%가 그 게임을 졌고,
 *        2·3구간에서 1점차 리드는 이기기에 부족했으며, 승자는 중반~후반에 5점 이상 차를 냄.
 * [SEN19] Senadheera V.V., Mayooran S., Dissanayake J.K., <Elbow, Wrist and Hand Tendinopathies in Badminton
 *        Players>, Am J Sports Sci Med 7(1):16-19, 2019 (DOI: 10.12691/ajssm-7-1-3) — 선수 25명 단면조사.
 *        팔꿈치·손목·손 힘줄 통증 경험 28%(팔꿈치 20%·손목 4%·손 4%), 그중 바깥쪽 팔꿈치(라켓 엘보)가
 *        45.9%로 가장 흔함. 상지 유연성 운동을 하지 않은 선수는 100%가 통증(연관 유의, p < 0.05).
 * [YOON21] Yoon S.Y., Kim Y.W., Shin I.S., Kang S., Moon H.I., Lee S.C., <The Beneficial Effects of Eccentric
 *        Exercise in the Management of Lateral Elbow Tendinopathy: A Systematic Review and Meta-Analysis>,
 *        J Clin Med 10(17):3968, 2021 (DOI: 10.3390/jcm10173968) — RCT 6편 429명.
 *        원심성(천천히 내리기) 운동을 더하면 통증(SMD -0.63)과 악력(SMD 1.05)이 더 좋아짐.
 *        다른 근력운동과 비교해도 통증은 더 줄었지만(SMD -0.30) 근력·기능 차이는 유의하지 않음
 *        → '천천히 내리기 + 스트레칭'을 기본으로, 세트는 10~15회 2~3세트.
 * [WEN11] Wen D.Y., Schultz B.J., Schaal B., Graham S.T., Kim B.S., <Eccentric Strengthening for Chronic Lateral
 *        Epicondylosis: A Prospective Randomized Study>, Sports Health 3(6):500-503, 2011
 *        (DOI: 10.1177/1941738111409690) — 28명 RCT. 원심성 운동이 스트레칭·물리치료보다 모든 시점에서
 *        우월하지는 않았고 8주에만 통증 이점 → 과장하지 않고 '4주 이상 꾸준히'로 안내.
 * [SONG18] Song M-S., Kang J-I., Kim B-R., <The Effect of Proprioceptive Neuromuscular Facilitation Wrist Taping
 *        and Rhythmic Stabilization Technique on Pain and Grip Strength in Badminton Players with Wrist Pain>,
 *        PNF and Movement, 2018 — 배드민턴 동호인 41명(손목 과사용 통증), 테이핑 3주에 통증·악력 개선.
 * [FONG21] Fong D.T.P., Mok K.M., Thompson I.M., Wang Y., Shan W., King M.A., <A lateral ankle sprain during
 *        a lateral backward step in badminton: A case report of a televised injury incident>,
 *        J Sport Health Sci 12(1):139-144, 2023 (DOI: 10.1016/j.jshs.2021.03.007) — 측후방 스텝 중 앞발 착지
 *        (발목 33° 저측굴곡·18° 내회전)가 급성 외측 염좌의 메커니즘. 예방은 앞발 착지 순간의 발목 제어.
 * [HSUEH16] Hsueh Y-C., Pan K-M., Tsai C-L., <Hop timing of split step and kinetics analysis of lower
 *        extremities in badminton start footwork>, ISBS Proceedings (34th Int. Conf. of Biomechanics in Sport),
 *        2016 — 대학 엘리트 남자 8명, 6방향. 스플릿 스텝의 뜀은 상대 타구 후 0.014~0.037초에 시작해
 *        0.117~0.138초에 착지했고, 이동 방향의 '반대쪽 다리'가 주 추진 다리였습니다. 상대 타구 후 0.3초 안에
 *        최대 밀기 힘에 도달할 때 리턴이 효과적 → '반대발로 0.3초 안에 밀기'의 근거.
 * [WANG24] Wang Y., Xu L., Jiang H., Yu L., Wu H., Mei Q., <Biomechanical Effects of the Badminton
 *        Split-Step on Forecourt Lunging Footwork>, Bioengineering 11(5):501, 2024
 *        (DOI: 10.3390/bioengineering11050501) — 대학 수준 남자 선수 18명, VICON 모션캡처·지면반력 분석.
 *        포핸드 런지에서는 스플릿 스텝을 밟으면 발이 닿는 순간 고관절 벌림·돌림이 커지고 무릎 굽힘이,
 *        백핸드 런지에서는 무릎 돌림이 커지는 대신 발목 돌림이 유의하게 줄었습니다(p < 0.05).
 *        첫 지면반력 피크의 하중률이 커지고 첫·둘째 피크 사이 간격이 좁아져, 앞으로 나가기 직전의
 *        스플릿 스텝이 힘을 받아내는 준비와 백핸드 착지의 발목 비틀림 부담을 함께 다룹니다.
 * [FOST98] Foster C., <Monitoring training in athletes with reference to overtraining syndrome>,
 *        Med Sci Sports Exerc 30(7):1164-1168, 1998 (DOI: 10.1097/00005768-199807000-00023) —
 *        세션 RPE 부하에서 '단조로움(monotony)' = 하루 부하 평균 ÷ 표준편차, '긴장(strain)' = 주간 총부하 × 단조로움.
 *        부하가 크면서 매일 비슷하게 쌓이면(단조로움↑) 몸살·감기 같은 증상이 그 선수의 기준선을 넘을 때 몰렸습니다.
 *        → 앱은 '지난 7일 중 쉰 날'과 하루 부하의 오르내림을 참고 지표로만 보여 줍니다(진단 아님).
 * [HADD17] Haddad M., Stylianides G., Djaoui L., Dellal A., Chamari K., <Session-RPE Method for Training Load
 *        Monitoring: Validity, Ecological Usefulness, and Influencing Factors>, Front Neurosci 11:612, 2017
 *        (DOI: 10.3389/fnins.2017.00612) — 세션 RPE(분 × 주관적 강도) 타당성 총설. 단조로움·긴장 계산식을
 *        Foster(1998) 그대로 정리: 단조로움 = 주간 하루 부하 평균/표준편차, 긴장 = 주간 총부하 × 단조로움.
 * [MA25]  Ma S., Xue W., Soh K.G. et al., <Effects of physical training programs on healthy badminton players'
 *        performance: a systematic review and meta-analysis>, BMC Sports Sci Med Rehabil, 2025
 *        (DOI: 10.1186/s13102-025-01199-y) — 15편·370명(메타 12편). 코어 훈련이 스매시·전·후위 기술과 민첩성,
 *        하지 저항운동이 파워, 밸런스 훈련이 균형, HIIT·SIT 가 VO2max 를 올림 → 한 가지 훈련으로는 다 덮이지 않음.
 * [WANG25] Wang T., Ng Y.G., Amri S., Kamalden T.F., Gao Z., <Effects of resistance training on performance in
 *        competitive badminton players: a systematic review>, Front Physiol, 2025 (DOI: 10.3389/fphys.2025.1548869) —
 *        하체 저항운동이 점프력에 가장 크고, 코어는 힘 전달, 상체는 스매시 속도에 도움(근거는 아직 적음).
 *        8주를 넘긴 프로그램이 짧은 것보다 효과적 → '주 2회로 8주'를 안내.
 * [WEN25] Wen J., Xu D., Gao X., Qu X., Zhang Z. 외, <Effects of foot rotation on ankle control and injury risk
 *        during badminton lunge landings>, BMC Sports Sci Med Rehabil 17(1):341, 2025
 *        (DOI: 10.1186/s13102-025-01393-y) — 남자 아마추어 30명, 모션캡처·힘판·표면근전도·족부 3D 유한요소해석.
 *        런지 착지에서 발끝 각도 3가지(중립 0°, toe-in 안쪽 20°, toe-out 바깥 20°)를 비교했습니다.
 *        toe-out은 발목 외번 각도·외번 모멘트·전후방 전단력·관절 충격량을 유의하게 줄였고
 *        (p < 0.001 / p = 0.025 / p = 0.047 / p = 0.038), 뒤꿈치에서 앞발 쪽으로 응력이 옮겨 가며
 *        비골근·하퇴삼두근 활성도가 높아 충격 흡수가 부드러워졌습니다.
 *        toe-in은 외번 부하·뒤꿈치 응력 집중이 커져 위험 → '진행 방향~조금 바깥(toe-out)'을 권합니다.
 *        (같은 연구에서 toe-out이 무릎 바깥쪽 벌어짐 각도는 조금 컸으므로 무릎 정렬은 별도 과제입니다.)
 * [XIAO26] Xiao D., Duan Y., Weng H., <Biomechanical risk factors for badminton injuries: a systematic review>,
 *        Res Sports Med 34(6):737-760, 2026 (DOI: 10.1080/15438627.2026.2680707) — 6개 DB 435편 → 전향적
 *        생체역학 연구 11편. 런지에서 시상면·이마면 무릎 모멘트 증가, 높은 최대 하중률, 경골 후방 이동이
 *        전방십자인대(ACL) 부상 위험과 연관. 착지에서는 무릎 안쪽 꺾임(knee valgus)·내회전·높은 수직
 *        지면반력이 위험을 높였습니다. 예방은 런지·착지 정렬 교정 + 햄스트링·회전근개 강화를 강조.
 * [CHENG24] Cheng K-C., Chiu Y-L., Tsai C-L., Hsu Y-L., Tsai Y-J., <Fatigue Affects Body Acceleration During
 *        Vertical Jumping and Agility Tasks in Elite Young Badminton Players>, Sports Health 17(1):126-134, 2024
 *        (DOI: 10.1177/19417381241245908) — 1부 리그 고등부 선수 38명(평균 16.2세, 경력 7.1년). 배드민턴
 *        풋워크·점프로 피로를 유도한 직후 수직 점프 높이가 최고·평균 모두 약 3~4cm 낮아졌고(p < 0.01),
 *        스쿼트(내려앉는) 구간의 하강 가속도가 커졌습니다(p < 0.05). 가속도 주파수 분석에서는 높은 주파수
 *        성분이 줄어 스스로 조절하는 힘이 떨어지고 탄성 조직(힘줄·인대)에 부담이 늘었다고 해석했습니다.
 *        → 피로가 쌓인 날의 연속 점프 스매시는 착지 충격이 커지므로, 네트 앞 짧은 볼·안정적인 풋워크로 전환.
 * [APRI23] Apriantono T.A., Herman I., Winata B., Chia-Smith Y-D., Akbari M.R., Ihsani S.I. 등,
 *        <Impact of Decreased Hamstring Flexibility and Trunk Muscle Strength Performance in Junior Badminton
 *        Athletes with a History of Knee Injuries: The Risk of Low Back Pain>, Int J Hum Mov Sports Sci 11(5), 2023
 *        (DOI: 10.13189/saj.2023.110504) — 17~19세 주니어 120명(무릎 부상 이력 60명). 무릎 부상 이력이 있는
 *        선수는 무릎 기능 점수(AKPS)가 낮을수록 허벅지 뒤(햄스트링) 유연성이 낮았고(남 r = -0.575, p = 0.001 ·
 *        여 r = -0.304, p = 0.018), 몸통 근력도 함께 낮았습니다(여 r = -0.354, p = 0.006).
 *        → 무릎 통증·햄스트링 뻣뻣함은 몸통 힘 저하와 함께 허리 통증 위험을 키우는 연쇄로 봅니다.
 * [SATRA25] Satra S.S., Bhurke A., <Comparison of Trunk Muscle Endurance and Modified Oswestry Disability
 *        Levels in Female Recreational Badminton Players With Low Back Pain>, IOSR J Sports Phys Educ
 *        12(5):01-06, 2025 (DOI: 10.9790/6737-1205010612) — 허리 통증이 4주 이상 이어진 여성 동호인 128명.
 *        몸통 회전 버티기(오른쪽) 시간이 길수록 일상 동작 불편 점수도 높았습니다(r = 0.174, p = 0.049).
 *        → 일반 코어 운동만으로는 부족하고, 좌우를 같은 시간으로 채우는 사이드 플랭크가 필요합니다.
 * [INGLE25] Ingle R.K., Vishwakarma B., Ganvir S., <Prevalence of calf muscle tightness and correlation between
 *        warm-up and cool-down with calf muscle tightness in recreational badminton players: A cross-sectional
 *        study>, Sri Ramachandra J Health Sci 5(2):65-70, 2025 (DOI: 10.25259/srjhs_14_2025) — 동호인 158명.
 *        무릎 벽 런지 검사(MWBLT)에서 26.6%(42명)가 종아리 뻣뻣함(발목 배측굴곡 제한)이었고, 이는 발목
 *        생체역학을 바꿔 아킬레스건 병증·발목 부상 위험을 올립니다. 경기 전 웜업은 상관이 거의 없었고
 *        (r = -0.006, p > 0.05), 경기 후 쿨다운·종아리 스트레칭은 강한 음의 상관(r = -0.890, p < 0.05)이었습니다.
 * [FAHL02] Fahlström M., Lorentzon R., Alfredson H., <Painful Conditions in the Achilles Tendon Region in Elite
 *        Badminton Players>, Am J Sports Med 30(1):51-54, 2002 (DOI: 10.1177/03635465020300012201) —
 *        스웨덴 엘리트부 66명(남 41·여 25). 32%(21명)가 최근 5년 안에 아킬레스건 부위 통증을 겪었고(지속 17%),
 *        겪은 선수는 주당 총 훈련 시간(전체·배드민턴·지구력·근력)이 유의하게 많았습니다.
 *        → 주간 누적 훈련량이 많을수록 아킬레스건 부하가 쌓이는 근거로 씁니다.
 * [PANG25] Pang J., Landers G., Lin Z., Pesch T., Anbalagan P., Girard O.,
 *        <Thermoregulatory Responses and Match Characteristics Across Successive Badminton Matches>,
 *        Int J Sports Physiol Perform 20(12):1647-1653, 2025 (DOI: 10.1123/ijspp.2024-0428) —
 *        훈련된 선수 28명(남 15·여 13)이 30분 단식 두 경기를 25분 휴식으로 연속 수행(실내 23.8℃, 습도 54.5%).
 *        심부 체온 최고 38.7℃(1경기)·38.6℃(2경기), 경기 시간의 46%(1경기)·31%(2경기)를 38.5℃ 이상에서 보냈습니다.
 *        경기 중 마신 물(484·465mL)이 땀 손실(566·497mL)을 거의 상쇄해 탈수를 체중 1% 아래로 유지했고,
 *        경기 특성(스트로크 수)은 오히려 늘었습니다(216→226회, p = 0.004) → 충분한 수분이 수행력을 지킨 핵심.
 * [ABIAN12] Abián-Vicén J., Del Coso J., González-Millán C., Salinero J.J., Abián P.,
 *        <Analysis of Dehydration and Strength in Elite Badminton Players>, PLoS ONE 7(5):e37821, 2012
 *        (DOI: 10.1371/journal.pone.0037821) — 엘리트 선수의 경기 중 탈수와 하체 근력·파워를 함께 측정.
 *        → 경기 중 수분 보충이 근력 유지와 이어지는 근거로 씁니다.
 * [ABIAN14] Abián-Vicén J., Castanedo A., Abián P., González-Millán C., Salinero J.J., Del Coso J.,
 *        <Influence of Successive Badminton Matches on Muscle Strength, Power, and Body-Fluid Balance in Elite
 *        Players>, Int J Sports Physiol Perform 9(4):689-694, 2014 (DOI: 10.1123/ijspp.2013-0269) —
 *        엘리트 13명(남 6·여 7) 실제 스페인 선수권 2회전·8강 추적. 발한량 1.04±0.62 / 0.98±0.43 L/h,
 *        재수분 0.69 / 0.91 L/h로 탈수를 0.47% / 0.23%(체중 1% 미만)로 지켰지만, 연속 라운드에서
 *        점프 높이는 37.51±8.83cm → 34.82±7.37cm로 줄었습니다(p < .05).
 *        → 물을 채우는 건 기본이고, 채워도 연속 라운드의 후반 점프는 조금씩 떨어지니 개수를 미리 줄입니다.
 * [CUTSEM19] Van Cutsem J., De Pauw K., Vandervaeren C., Marcora S., Meeusen R., Roelands B.,
 *        <Mental fatigue impairs visuomotor response time in badminton players and controls>,
 *        Psychol Sport Exerc 45:101579, 2019 (DOI: 10.1016/j.psychsport.2019.101579) —
 *        배드민턴 선수 9명 + 대조군 11명이 90분 스트룹 과제(정신적 피로) 또는 다큐멘터리(대조)를 본 뒤
 *        시각-운동 과제를 했습니다. 정신적으로 지친 상태에서 복잡한 자극에 대한 반응이 약 7% 느려졌고
 *        (p < 0.001), 배드민턴 선수도 대조군과 똑같이 느려져 '선수라서 덜 지친다'는 건 없었습니다.
 *        → 머리가 지친 날은 판단이 필요한 기술(리시브·코스 선택)이 먼저 흔들립니다.
 * [DING24] Ding C., Soh K.G., Sun H., Roslan S., Cao S., Zhao Y., <Does mental fatigue affect performance in
 *        racket sports? A systematic review>, BMC Sports Sci Med Rehabil 16:179, 2024
 *        (DOI: 10.1186/s13102-024-00963-w) — 라켓 종목(배드민턴·테니스·탁구·파델) 문헌고찰.
 *        지각-인지 수행(반응시간·정확도)은 정신적 피로에서 떨어졌고, 신체 수행(점프 높이 등)은
 *        연구마다 달랐습니다. 배드민턴을 포함한 개별 연구에서는 시각-운동 반응이 약 7% 느려졌습니다([CUTSEM19])
 *        → 몸은 멀쩡해도 반응·타이밍이 먼저 무너지는 근거로 씁니다(리시브 첫발 카드의 정신 피로 루틴).
 * [TOWLER23] Towler H., King M., <Comparing smash performance and technique between elite male and female
 *        international badminton players>, Int J Racket Sports Sci 5(1):47-56, 2023 (DOI 10.30827/ijrss.33248) —
 *        국제대회 남 26·여 26명 3D 분석(400Hz). 타점 높이 남 2.90±0.13m(신장 1.82m의 1.59배)·여 2.46±0.15m
 *        (1.71m의 1.44배), 점프 높이 남 53.6±9.4cm·여 14.5±11.0cm. 타점이 높을수록 셔틀이 더 아래로 꽂혔고
 *        (수평 아래 13.3° vs 7.3°, 6° 차이) 셔틀 속도도 빨랐습니다(98.7 vs 78.5 m/s).
 *        → 스매시가 뜨거나 네트에 걸릴 때 '타점이 몸 뒤/낮은 쪽으로 밀렸는지'를 먼저 보는 근거.
 * [WANG98] Wang H-S.(王鶴森) 등, ISBS 1998 (대만 엘리트 7명) — 타점이 신장의 145%(스매시)·159%(점프 스매시).
 *        같은 방향의 값이라 앱은 '타점은 키의 1.4~1.6배'로만 화면에 씁니다(js/pose.js 와 같은 기준).
 * [SHIS26] Shishido H., Nishijima T., <Indicator analysis of the footwork in the world's top badminton
 *        athletes based on markerless motion measurement>, Front Sports Act Living, 2026-04-02
 *        (DOI: 10.3389/fspor.2026.1753118) — BWF 세계선수권 단식 영상을 YOLOv11·호모그래피로 분석
 *        (같은 방법의 좌표 추정 오차 44.8±22.6mm). 랠리 초반에는 최상위 선수도 짧은 구간에서 큰 속도
 *        변화를 보였고, 랠리가 길어지면 평균 속도와 변동성이 함께 줄어 페이스를 조절했습니다.
 *        코트 위치 히트맵: 최상위 선수는 득점 랠리에서 코트 중앙을 중심으로 한 대칭·원형 분포였고,
 *        고교 선수는 중앙보다 약 1m 네트 쪽에 봉우리가 생긴 길쭉한 타원(좌우로 약 45° 기움)이었습니다.
 *        실점 랠리에서 최상위 선수는 앞뒤 폭이 조금 늘 뿐 중앙을 지켰고, 고교 선수는 더 비대칭이었습니다.
 *        저자들은 이 히트맵을 서술적 시각화로만 제시했습니다(존별 점유 통계검정 없음) → '중앙 복귀' 근거.
 * [XIE22] Xie Y.C., Xie X., Xia H., Zhao Z., <Algorithmic Study on Position and Movement Method of
 *        Badminton Doubles>, Scientific Programming 2022:6422442 (DOI: 10.1155/2022/6422442) — BWF 슈퍼시리즈
 *        2019 결승 10경기 속도 파라미터로 복식 최적 위치를 수치 모델로 풀어, 공격 구역(전위 네트 구역 +
 *        중간 킬·드롭 구역)과 수비 구역(좌·우 전방 삼각 구역)을 나누고 두 구역 경계를 잇는 '회전 경로'로
 *        공격↔수비를 전환한다고 정리했습니다. 전환 때는 직선으로 움직여 이동 거리를 줄이라고 권합니다.
 * [LEE12] 이행섭·채원식·정재후, <배드민턴 포핸드 헤어핀 동작 시 숙련 정도에 따른 손가락 압력 및
 *        운동학적 변인 비교 분석>, 한국운동역학회지 22(4):387-394, 2012 (DOI: 10.5103/KJSB.2012.22.4.387)
 *        — 엘리트 8명(경력 6년 이상) vs 동호인 8명(1년 미만), 포핸드 헤어핀.
 *        · 임팩트 구간 시간 0.06±0.04초 vs 0.17±0.11초(p = .028) — 숙련자는 뒤꿈치가 닿는 순간 칩니다.
 *        · 임팩트 때 셔틀콕 높이 1.50±0.16m vs 1.04±0.08m(p < .001) — 네트 테이프 높이 근처에서 잡습니다.
 *        · 중지 3.74 vs 0.43 N/cm²·약지 4.87 vs 2.75·손바닥 4.82 vs 2.59(p = .006/.022/.007) —
 *          검지 중절골을 축으로 중지·약지로 라켓을 위에서 아래로 누릅니다.
 *        · 몸통 전경각·측경각은 숙련자가 작고, 라켓 헤드 좌우 각은 큽니다(손목 벌림으로 방향을 맞춤).
 * [ROSSI10] Rossi J., Foissac M., Baly L., Vigouroux L., Grélot L., <Poster Session II, July 14th 2010 —
 *        Abstracts: grip force in badminton strokes>, Procedia Engineering 2(2), 2010
 *        (DOI: 10.1016/j.proeng.2010.04.185) — 동호인 10명, 라켓 그립에 압력 센서.
 *        최대 그립 힘 포핸드 117.0±45.7N · 백핸드 166.1±58.3N · 스매시 209.0±56.1N · 네트 롤 83.8±59.2N
 *        → 네트 샷 그립은 스매시의 약 40%. 힘을 빼면 손목 가동 범위가 남아 정확도가 올라간다고 해석합니다.
 * [KALD22] Kaldau N.C., Nedergaard N.J., Hölmich P., Bencke J., <Adjusted Landing Technique Reduces the
 *        Load on the Achilles Tendon in Badminton Players>, Journal of Sports Science and Medicine 21(2):224-232,
 *        2022 (DOI: 10.52082/jssm.2022.224 · PMC9157523) — 덴마크 남자 20명(동호인 10 · 엘리트 10), 3D 동작분석·힘판.
 *        포핸드 점프 스트로크(후위) 뒤 라켓 반대발로 내려앉는 착지를 두 가지로 비교했습니다.
 *        · 습관 착지(발 정면, 중립): 착지 다리 바깥 회전 22±21°, 아킬레스건 최대 부하 67.7±18.9 N/kg.
 *        · 시저스 킥 착지(발을 바깥으로 열기): 78±10° (p < 0.001, d = 2.34),
 *          아킬레스건 최대 부하 50±14 N/kg (p = 0.005, d = 1.17) → 약 25% 감소.
 *        · 엘리트 10명의 시저스 킥: 발 82±4°, 부하 55.3±10.7 N/kg — 동호인이 자세만 바꿔도 엘리트와 비슷해졌습니다.
 *        · 절대 부하 5,278±1,227 N → 3,960±1,181 N(p = 0.003). 점프 높이·앞으로 나가는 속도는 그대로였습니다.
 *        · 이 연구는 통증·부상 이력이 없는 선수들이 라켓·셔틀 없이 실험실에서 점프 동작만 한 실험이고,
 *          저자들도 '부상 위험이 실제로 줄었다'까지는 아직 확인이 필요하다고 적었습니다.
 *        → 앱은 '점프 스매시 착지에서 라켓 반대발을 70~80° 바깥으로 열고 1초 버티기'로만 안내하고,
 *          N/kg·p값·DOI는 stats와 맨 아래 참고 논문 한 줄에만 둡니다. 실존 선수 이름은 쓰지 않습니다.
 * ============================================================ */
(function (root) {
  'use strict';
  var BM = root.BM = root.BM || {};
  var U = BM.util;

  var LEVEL_FALLBACK = '일반부';

  /* ---------- 급수(7단계) ---------- */
  var GRADES = ['초심', 'D조', 'C조', 'B조', 'A조', '선수부', '자강'];
  var GRADE_TIER = { '초심': 0, 'D조': 1, 'C조': 2, 'B조': 3, 'A조': 4, '선수부': 5, '자강': 6 };
  var GRADE_ALIAS = {
    '초보용': '초심', '초보': '초심', '입문': '초심',
    '일반부': 'C조', '중급': 'C조', '일반': 'C조',
    '상급': 'B조',
    '선수': '선수부', '선출': '선수부'
  };
  /* 급수를 모르거나 예전 값일 때 되돌아갈 세트 문구 */
  var TIER_LEGACY = ['초보용', '초보용', '일반부', '일반부', '상급', '선수부', '선수부'];

  /* ---------- 논문에서 가져온 기준값 ----------
   * 화면 문구와 테스트가 같은 숫자를 쓰도록 한 곳에 모읍니다.
   * [SHIS25] 스플릿 스텝 · [HA10] 남자복식 서브/리시브 */
  var SPLIT_STEP = {
    reactionSec: [0.24, 0.25],        // 상대 타구 → 첫 발이 땅에서 떨어질 때까지
    stanceHeightRatio: [0.51, 0.52],  // 스탠스 폭 ÷ 신장
    baseRadiusCm: [42, 55],           // 베이스 중앙에서 스플릿 스텝 위치까지(선수별 중앙값)
    /* bm-v1.180.0 — 스플릿 스텝 타이밍 카드가 같은 숫자를 쓰도록 여기에 함께 둡니다.
     * [HSUEH16] 상대 타구 → 홉(발이 떠 있는 구간) / 상대 타구 → 착지 / 반대발 최대 밀기 한계 */
    hopSec: [0.014, 0.037],
    landSec: [0.117, 0.138],
    pushSec: 0.3,
    /* [WANG24] 남자 18명 · 포핸드 런지 첫 VGRF 피크 부하율(N/kg%) · 첫·둘째 피크 간격(%) */
    wangN: 18, wangRateFrom: 33.30, wangRateTo: 40.06, wangGapFrom: 9.9, wangGapTo: 7.5,
    title: '스플릿 스텝 타이밍',
    label: '임팩트 박자 · 첫 발 반응 · 약 7분',
    minutes: 7,
    /* 약점·메모에서 잡는 말 — '풋워크가 늦다'처럼 '늦' 한 글자만 적어도 켜집니다 */
    words: ['풋워크', '스텝', '스플릿', '발놀림', '출발', '반응', '수비', '리시브', '런지', '늦'],
    /* 높이 뛰는 홉을 피해야 하는 부위 — 오늘이면 하체 드릴 쉼(pause), 지난 기록이면 낮은 스플릿(guarded) */
    guardAreas: ['무릎', '발목', '아킬레스건', '발바닥', '발', '종아리', '정강이'],
    painSafeMax: 3,
    source: 'Shishido & Nishijima, PLoS ONE 20(1):e0316632, 2025',
    sourceShort: '참고 논문 · Shishido & Nishijima 2025 PLoS ONE (첫 발 0.25초·스탠스 폭 50%) · ' +
      'Hsueh, Pan & Tsai 2016 ISBS (타구 0.014~0.037초 홉·반대발 0.3초 밀기) · ' +
      'Wang et al. 2024 Bioengineering 11(5):501 (런지 앞 스플릿 스텝)',
    sourceAll: 'Shishido H. & Nishijima T., PLoS ONE 20(1):e0316632, 2025 (DOI: 10.1371/journal.pone.0316632) · ' +
      'Hsueh Y-C., Pan K-M. & Tsai C-L., ISBS Proceedings 34th Int. Conf. of Biomechanics in Sport, 2016 · ' +
      'Wang Y. et al., Bioengineering 11(5):501, 2024 (DOI: 10.3390/bioengineering11050501)'
  };
  var DOUBLES_SERVE = {
    bodyPct: [67, 70],                // 몸쪽 서브 비중
    lossPct: [23, 25],                // 그때의 서브 실점률
    straightPct: [20, 22],
    crossPct: [10, 11],
    source: '하태권·김홍기·구해모·박종철, 체육과학연구 21(1):947-955, 2010'
  };
  var DOUBLES_RECEIVE = {
    shortDrivePct: [38, 46],
    drivePct: [21, 34],
    hairpinPct: [15, 28],
    source: DOUBLES_SERVE.source
  };

  function rng(pair, unit) {
    return pair[0] + '~' + pair[1] + (unit || '');
  }

  function gradeOf(level) {
    var s = String(level == null ? '' : level).trim().replace(/\s+/g, '');
    if (!s) return '';
    if (GRADE_TIER[s] != null) return s;
    if (GRADE_ALIAS[s]) return GRADE_ALIAS[s];
    var m = s.match(/^([ABCD])조$/i);
    if (m) return m[1].toUpperCase() + '조';
    if (s.indexOf('자강') >= 0) return '자강';
    if (s.indexOf('선수') >= 0) return '선수부';
    if (s.indexOf('초심') >= 0 || s.indexOf('초보') >= 0) return '초심';
    if (s.indexOf('상급') >= 0) return 'B조';
    if (s.indexOf('일반') >= 0 || s.indexOf('중급') >= 0) return 'C조';
    return '';
  }

  function tierOf(level) {
    var g = gradeOf(level);
    return g ? GRADE_TIER[g] : -1;
  }

  /* ---------- 급수별 세트 문구 만들기 ----------
   * vol('회', [20,25,30,35,40,45,50], [2,3,3,4,4,4,5])
   *   → { 초심:'20회 × 2세트', 'D조':'25회 × 3세트', … '자강':'50회 × 5세트' }
   * 급수 7단계마다 숫자를 따로 두어 '초심용/일반부' 식의 두루뭉술한 처방을 없앱니다. */
  function vol(unit, perSet, setCount) {
    var out = {};
    GRADES.forEach(function (g, i) {
      out[g] = perSet[i] + unit + ' × ' + setCount[i] + '세트';
    });
    return out;
  }

  /* ---------- 실전 드라이브·초구 기준 (bm-v1.94.0) ----------
   * 체전 1등 선수 현장 기준(사용자 제보 2026-11-27)을 그대로 옮겼습니다.
   *   "드라이브 칠 때 검지 손가락에 신경 써서 힘을 주고, 끊어 치지 않고 스윙을 짧게 한다"
   *   "초구는 직선(지선) 가운데로 누르는 게 기본"
   * 드릴·약점 코칭·전술 노트가 같은 문장을 쓰도록 한 곳에 모읍니다.
   * 실명은 쓰지 않고 '체전 1등 선수 현장 기준'으로만 부릅니다. */
  var PRO_DRIVE = {
    source: '체전 1등 선수 현장 기준(2026-11-27)',
    finger: '검지 손가락에 신경 써서 힘을 실어 주고',
    short: '라켓을 길게 휘두르거나 툭 끊어 치지 말고 스윙을 짧게',
    push: '짧은 스윙으로 간결하게 밀어 치기',
    first: '초구(첫 리턴)는 무리하게 코너를 찌르지 말고 직선 가운데로 눌러 주는 게 기본'
  };

  /* ---------- 기술별 드릴 ----------
   * 각 드릴의 sets는 7급수 전부를 갖습니다. (예전 4단계 문구도 setsFor가 받아 줍니다) */
  var DRILLS = {
    '드라이브': [
      {
        name: '드라이브 기본 반복',
        method: '포핸드 드라이브는 ' + PRO_DRIVE.finger + ', 툭 끊어 치지 않고 스윙을 짧게 밀듯 칩니다. 같은 코스로 반복하며 타점은 몸 앞, 파트너 없이 벽치기로도 됩니다.',
        sets: vol('회', [20, 25, 30, 35, 40, 45, 50], [2, 3, 3, 3, 4, 4, 4]),
        point: '검지에 힘 실어 주고 · 짧은 스윙으로 밀어 치기'
      },
      {
        name: '드라이브 코스 변경',
        method: '좌우 코스를 번갈아 보내 상대 움직임을 만듭니다. 복식에서는 중앙(두 선수 사이)을 겨냥하는 것이 기본입니다.',
        sets: vol('분', [1, 2, 2, 2, 3, 3, 3], [2, 3, 3, 4, 4, 4, 5]),
        point: '샷 후 바로 준비 자세(라켓 들고)로 복귀'
      },
      {
        name: '드라이브 연결 3구',
        method: '짧은 스윙으로 밀듯 치는 감각 그대로 드라이브 → 드라이브 → 공격(스매시/푸시) 3구를 이어갑니다. 서브 리시브 뒤 드라이브 싸움을 견디는 힘을 만들고, 랠리 중에 크게 휘두르면 다음 공 준비가 늦습니다.',
        sets: vol('랠리', [6, 8, 10, 10, 12, 12, 15], [2, 3, 3, 4, 4, 4, 4]),
        point: '3구째에 반드시 아래로(공격) 바꾸기'
      },
      {
        name: '드라이브 방향 속이기',
        method: '같은 스윙에서 스트레이트/크로스로 갈라 보냅니다. 손목이 아니라 그립을 살짝 풀어 면을 돌립니다.',
        sets: vol('회', [10, 12, 15, 15, 20, 20, 25], [2, 3, 3, 3, 4, 4, 4]),
        point: '스윙은 크게, 임팩트 순간만 방향'
      }
    ],
    '헤어핀': [
      {
        name: '네트 앞 헤어핀 정확도',
        method: '셔틀을 네트 바로 위로 낮게 넘깁니다. 20개씩 끊어 세트로 진행하세요.',
        sets: vol('개', [15, 20, 20, 25, 25, 30, 30], [3, 3, 4, 4, 4, 4, 5]),
        point: '라켓 면 고정, 손목 힘 빼기'
      },
      {
        name: '헤어핀 ↔ 리프트 전환',
        method: '같은 자리에서 헤어핀과 리프트를 번갈아 보내 상대를 흔듭니다. BWF 코치 매뉴얼도 네트 앞 선택지를 두 가지로 좁히는 훈련을 권합니다.',
        sets: vol('분', [1, 2, 2, 2, 3, 3, 3], [2, 3, 3, 4, 4, 4, 4]),
        point: '상대 자세를 보고 치기 전에 결정'
      },
      {
        name: '풋워크 붙여 헤어핀',
        method: '앞으로 나가는 2보 스텝 후 바로 헤어핀. 런지에서 뒤발을 끌지 않고 상체를 낮게.',
        sets: vol('회', [8, 10, 10, 12, 15, 15, 20], [2, 3, 3, 4, 4, 4, 4]),
        point: '오른발(오른손잡이) 앞으로, 무릎이 발끝을 넘지 않게'
      },
      {
        name: '스피닝 넷샷',
        method: '셔틀을 회전시켜 상대가 깔끔하게 못 받게 만드는 넷샷. 손목을 옆으로 살짝 튕깁니다. (BWF 단식 네트 플레이 응용)',
        sets: vol('회', [8, 10, 12, 15, 15, 20, 20], [2, 2, 3, 3, 3, 4, 4]),
        point: '네트 높이 위에서 잡고, 아래로 내려 찍지 않기'
      }
    ],
    '드롭': [
      {
        name: '드롭 낙하 지점 목표',
        method: '코트 앞쪽을 3구역으로 나눠 원하는 구역에 떨어뜨립니다. 네트에서 1~1.5m 지점을 기본 목표로.',
        sets: vol('회', [10, 12, 15, 15, 20, 20, 20], [3, 3, 4, 4, 4, 5, 5]),
        point: '타구 순간 라켓 페이스 각도 유지'
      },
      {
        name: '클리어·드롭 같은 자세',
        method: '똑같은 스윙에서 클리어와 드롭을 섞어 상대 타이밍을 뺏습니다. 백스윙 크기는 같게.',
        sets: vol('랠리', [6, 8, 10, 10, 12, 12, 12], [3, 3, 3, 4, 4, 4, 4]),
        point: '팔 스윙은 같게, 임팩트 힘만 조절'
      },
      {
        name: '드롭 후 네트 앞 전진',
        method: '드롭을 보낸 뒤 곧바로 네트 앞으로 붙는 2단 동작. 상대 리프트가 짧으면 그대로 킬.',
        sets: vol('회', [6, 8, 10, 10, 12, 12, 12], [3, 3, 3, 4, 4, 4, 4]),
        point: '샷 직후 멈추지 말고 앞으로'
      },
      {
        name: '풀드 드롭(뒤로 밀린 상황)',
        method: '셔틀이 뒤에 있을 때 억지로 내리지 않고 살짝 끌어서 앞쪽으로. 상대 공격을 막는 안전한 선택입니다.',
        sets: vol('회', [8, 10, 12, 12, 15, 15, 15], [2, 3, 3, 3, 4, 4, 4]),
        point: '어깨에 힘 빼고 팔로 끌어내리기'
      }
    ],
    '클리어': [
      {
        name: '하이클리어 깊이',
        method: '백코트 끝 라인을 목표로 최대한 깊게. 파트너는 위치만 확인해 주세요.',
        sets: vol('회', [15, 20, 20, 25, 25, 30, 30], [3, 3, 4, 4, 4, 4, 4]),
        point: '임팩트 후 팔을 끝까지 뻗어 마무리'
      },
      {
        name: '백핸드 클리어',
        method: '백핸드로도 코트 끝까지. 처음엔 절반 코트부터, 익숙해지면 풀코트.',
        sets: vol('회', [8, 10, 12, 15, 15, 20, 20], [3, 3, 4, 4, 4, 4, 4]),
        point: '팔 힘 대신 몸통 회전과 짧은 그립'
      },
      {
        name: '클리어 → 수비 연결',
        method: '클리어를 올린 뒤 상대 공격을 받는 수비 자세로 바로 전환합니다.',
        sets: vol('랠리', [6, 8, 10, 10, 12, 12, 15], [3, 3, 3, 4, 4, 4, 4]),
        point: '클리어 후 센터 복귀, 라켓은 가슴 높이에'
      },
      {
        name: '공격적 클리어(플랫)',
        method: '일부러 낮고 빠르게 올려 상대 백스윙 시간을 줄입니다. B조 이상에서 상대 리듬을 끊는 카드로 씁니다.',
        sets: vol('회', [6, 8, 10, 10, 12, 15, 15], [2, 2, 3, 3, 4, 4, 4]),
        point: '상대 머리 위를 지나되 내려앉지 않게'
      }
    ],
    '스매시': [
      {
        name: '스매시 임팩트 반복',
        method: '높은 타점에 정확히 맞히는 연습만 따로 합니다. 손(또는 콕)을 높이 든 채 진행.',
        sets: vol('회', [10, 15, 15, 20, 20, 25, 25], [3, 3, 3, 3, 4, 4, 4]),
        point: '팔꿈치를 먼저 올리고 손목은 마지막에'
      },
      {
        name: '점프 스매시 착지 밸런스',
        method: '점프 후 착지에서 1초 버티기까지 한 동작. 무릎과 발목 상해 예방에 가장 중요한 부분입니다.',
        sets: vol('회', [6, 8, 8, 10, 10, 12, 12], [3, 3, 3, 3, 4, 4, 4]),
        point: '착지 후 흔들리지 않게 — 무릎은 발끝 방향으로 벌리고 엉덩이를 뒤로 빼며 부드럽게 흡수'
      },
      {
        name: '스매시 좌우 코스',
        method: '같은 위치에서 좌우로 갈라 보내 상대 수비를 흔듭니다. 복식에서는 중앙·스트레이트가 우선.',
        sets: vol('분', [1, 2, 2, 2, 3, 3, 3], [2, 3, 4, 4, 4, 4, 4]),
        point: '몸 방향으로 코스를 만들기'
      },
      {
        name: '연속 스매시 → 앞 전진',
        method: '스매시 2개 뒤 네트 앞으로 따라 들어가는 공격 로테이션. 상대가 짧게 리프트할 때 바로 결정합니다. (BWF 복식 후위 공격 응용)',
        sets: vol('랠리', [4, 6, 6, 8, 8, 10, 10], [2, 3, 3, 4, 4, 4, 4]),
        point: '내려찍은 뒤 멈추지 말고 2보 전진'
      }
    ],
    '풋워크': [
      {
        name: '육각 풋워크',
        method: '중앙에서 6방향으로 나갔다 오는 스텝. 30초 하고 30초 쉽니다. 매번 출발은 스플릿 스텝에서 시작하세요.',
        sets: vol('초', [20, 25, 30, 35, 40, 45, 50], [4, 4, 5, 5, 6, 6, 7]),
        point: '앞꿈치로 딛고 소리 나지 않게'
      },
      {
        name: '스플릿스텝 타이밍',
        method: '상대가 치는 순간 발이 땅에서 살짝 떠 있다가 내려오게. 2023 BWF 세계선수권 남자단식 Top 4 연구에서 반응시간(상대 타구 → 첫 발)은 ' + rng(SPLIT_STEP.reactionSec, '초') + ', 스탠스 폭은 신장의 약 50%(' + rng(SPLIT_STEP.stanceHeightRatio) + '배)였습니다. BWF 매뉴얼의 무브먼트 사이클 시작 단계입니다.',
        sets: vol('회', [10, 15, 20, 20, 25, 25, 30], [3, 3, 3, 4, 4, 4, 4]),
        point: '상대 라켓을 보고 발은 먼저 — 스탠스는 어깨보다 넓게(신장의 절반)'
      },
      {
        name: '스플릿 스텝 → 전위 런지',
        method: '앞으로 뛰어나가기 직전에 두 발을 살짝 떼며 박자를 맞춘 뒤, 포핸드·백핸드 쪽으로 길게 런지합니다. 두 발이 땅에서 떠 있는 순간이 상대 타구와 맞아야 하고, 런지로 딛는 발은 발바닥 전체로 내려놓으세요. 스플릿 스텝을 넣은 런지와 넣지 않은 런지를 번갈아 해 보면 차이가 느껴집니다.',
        sets: vol('회', [6, 8, 10, 12, 12, 15, 15], [2, 2, 3, 3, 3, 4, 4]),
        point: '나가기 직전 두 발 살짝 떼며 박자 → 백핸드로 길게 뻗을 때 발목이 덜 비틀려요'
      },
      {
        name: '베이스 복귀 스플릿스텝',
        method: '코트 중앙(베이스)으로 돌아온 뒤 곧바로 스플릿 스텝. 상위 선수들은 베이스에서 평균 ' + rng(SPLIT_STEP.baseRadiusCm, 'cm') + ' 거리에 자리를 잡고 다음 샷을 기다렸습니다. 파트너가 네 방향으로 셔틀을 보내면 복귀 → 스플릿 → 첫 발까지 끊김 없이 이어 갑니다.',
        sets: vol('회', [8, 10, 12, 15, 15, 20, 20], [2, 3, 3, 4, 4, 4, 4]),
        point: '복귀는 베이스 근처(50cm 안팎), 스플릿은 상대 타구 순간'
      },
      {
        name: '섀도 배드민턴 6방향',
        method: '라켓 없이도 좋습니다. 각 방향으로 나가 스윙 동작까지 하고 복귀합니다.',
        sets: vol('분', [1, 1, 1, 2, 2, 2, 2], [2, 3, 3, 4, 4, 4, 4]),
        point: '나가기 전에 스플릿스텝 먼저'
      },
      {
        name: '전후 스텝 사다리',
        method: '앞뒤로 빠르게 오가는 스텝으로 코트 길이 감각을 만듭니다.',
        sets: vol('회', [10, 15, 15, 20, 20, 25, 25], [3, 3, 3, 3, 4, 4, 4]),
        point: '상체 세우고 발만 빠르게'
      }
    ],
    '서브': [
      {
        name: '숏서브 네트 낮게',
        method: '네트 위 10cm 안으로 떨어지는 숏서브 반복. 복식에서는 T자 부근이 기본 목표입니다. 국내 국가대표 남자복식 분석에서 몸쪽 서브가 ' + rng(DOUBLES_SERVE.bodyPct, '%') + '로 몰린 조는 서브 실점이 ' + rng(DOUBLES_SERVE.lossPct, '%') + '까지 올랐으니, 같은 자세에서 직선·대각을 섞으세요.',
        sets: vol('회', [15, 20, 20, 25, 25, 30, 30], [3, 3, 3, 4, 4, 4, 4]),
        point: '셔틀을 떨어뜨리지 말고 라켓 면으로 밀기'
      },
      {
        name: '롱서브/플릭서브 깊이',
        method: '백코트 끝까지 길게 보내는 서브. 단식에서 낮은 서브를 계속 쓰다가 한 번씩 섞으면 리시브 타이밍을 흔듭니다.',
        sets: vol('회', [6, 10, 10, 12, 12, 15, 15], [3, 3, 3, 4, 4, 4, 4]),
        point: '허리 회전으로 힘 만들기 (팔로 치지 않기)'
      },
      {
        name: '서브 → 3구 연결',
        method: '서브 → 상대 리시브 → 내 3구째까지 정해진 패턴을 반복합니다. 복식 기본은 숏서브 후 전위가 네트를 지키는 것.',
        sets: vol('랠리', [6, 8, 10, 10, 12, 12, 15], [2, 3, 3, 4, 4, 4, 4]),
        point: '서브 후 손을 내리지 말고 라켓 들고 준비'
      },
      {
        name: '서브 코스 압박',
        method: '중앙·몸쪽·바깥쪽으로 조금씩 바꿔 리시버의 선 자세를 흔듭니다. 몸쪽은 강하지만 단독으로 쓰면 읽힙니다 — 직선 ' + rng(DOUBLES_SERVE.straightPct, '%') + '·대각 ' + rng(DOUBLES_SERVE.crossPct, '%') + '도 같은 비중으로 섞어야 하고, 넓게 주는 서브는 리스크가 크다는 점을 기억하세요.',
        sets: vol('회', [10, 12, 15, 15, 20, 20, 25], [2, 2, 3, 3, 3, 4, 4]),
        point: '같은 자세로 세 방향 — 몸쪽만 반복하지 않기'
      }
    ],
    '리시브': [
      {
        name: '리시브 반응 훈련',
        method: '파트너가 신호를 주면 바로 리시브로 반응하는 연습.',
        sets: vol('회', [15, 20, 20, 25, 25, 30, 30], [3, 3, 3, 4, 4, 4, 4]),
        point: '라켓 들고 무릎 굽힌 준비 자세'
      },
      {
        name: '서브 리시브 코스',
        method: '초구(첫 리턴)는 무리하게 코너를 찌르지 말고 직선 가운데로 눌러 주는 게 기본입니다. 상대 서브를 헤어핀·드라이브·푸시로 받아내고, 복식은 네트 앞을 먼저 차지하는 리시브가 가장 좋습니다. 국내 국가대표 복식 분석에서 리시브 기술이 숏 드라이브 ' + rng(DOUBLES_RECEIVE.shortDrivePct, '%') + '·드라이브 ' + rng(DOUBLES_RECEIVE.drivePct, '%') + '·헤어핀 ' + rng(DOUBLES_RECEIVE.hairpinPct, '%') + '에 몰렸으니 한 구질만 반복하지 마세요.',
        sets: vol('랠리', [6, 8, 10, 10, 12, 12, 12], [3, 3, 3, 4, 4, 4, 4]),
        point: '초구는 직선 가운데로 눌러 두고, 서브 오기 전에 받을 곳 정해두기'
      },
      {
        name: '리시브 구질 3종 전환',
        method: '같은 서브에 헤어핀·숏 드라이브·드라이브를 번갈아 받습니다. 상대 서브 코스(몸쪽·직선·대각)마다 받는 구질을 정해 두면 리시브 실점이 줄어듭니다. 코스는 중앙·대각·직선을 골고루 섞어요.',
        sets: vol('랠리', [6, 8, 10, 12, 12, 15, 15], [2, 3, 3, 4, 4, 4, 4]),
        point: '서브 오기 전에 구질과 코스를 먼저 결정'
      },
      {
        name: '빠른 드라이브 리시브',
        method: '빠른 드라이브를 받아내며 라켓 면만으로 방향 바꾸기.',
        sets: vol('분', [1, 1, 1, 2, 2, 2, 2], [3, 3, 4, 4, 4, 4, 5]),
        point: '스윙 줄이고 타이밍으로'
      },
      {
        name: '리시브에서 공격 전환(4구)',
        method: '리시브 → 상대 리턴 → 내 3구 → 4구 공격까지. 리시브 팀이 4구 안에 아래로 만드는 것이 목표입니다. (BWF 복식 3·4구 보너스 게임 방식)',
        sets: vol('랠리', [4, 6, 6, 8, 8, 10, 10], [2, 3, 3, 3, 4, 4, 4]),
        point: '4구째까지 반드시 공격으로'
      }
    ],
    '수비': [
      {
        name: '수비 타이밍 — 예측했을 때 / 아닐 때',
        method: '코스를 예측한 공은 앞에서 짧게 잡아 상대를 압박하고, 예측하지 못한 공은 몸 쪽 뒤로 살짝 당겨 시간을 벌어 받아칩니다. 앞에서 급하게 치려 하면 공이 더 빠르게 느껴져요.',
        sets: vol('랠리', [6, 8, 10, 10, 12, 12, 15], [2, 3, 3, 3, 4, 4, 4]),
        point: '예측했으면 앞에서 짧게 / 예측 못 했으면 뒤로 당겨 여유롭게'
      },
      {
        name: '좌우 수비 블록',
        method: '스매시를 블록으로 되받아 네트 앞으로. 좌우로 흔들리며 자세가 무너지지 않게.',
        sets: vol('회', [10, 12, 15, 15, 20, 20, 25], [3, 3, 3, 4, 4, 4, 4]),
        point: '라켓을 낮게, 손목 받침으로'
      },
      {
        name: '드라이브 카운터',
        method: '스매시를 드라이브로 받아 바로 공격권을 되찾습니다. 힘보다 코스.',
        sets: vol('랠리', [6, 8, 10, 10, 12, 12, 15], [2, 3, 3, 4, 4, 4, 4]),
        point: '상대 몸쪽이나 빈 곳으로'
      },
      {
        name: '수비 → 로테이션',
        method: '블록/드라이브 후 앞으로 나가 네트를 차지하는 2단 전환. 파트너와 좌우→전후로 바뀌는 연습입니다.',
        sets: vol('랠리', [4, 6, 8, 8, 10, 10, 12], [2, 2, 3, 3, 4, 4, 4]),
        point: '받은 사람이 앞으로, 파트너는 반대쪽 뒤로'
      },
      {
        name: '한 발 수비(리치)',
        method: '넓게 벌린 좌우 수비에서 한 발만 내디뎌 받는 연습. 발목·무릎 부담을 줄이는 정확한 런지가 핵심.',
        sets: vol('회', [10, 10, 12, 15, 15, 20, 20], [2, 3, 3, 3, 4, 4, 4]),
        point: '무릎이 안쪽으로 무너지지 않게 — 딛는 발끝은 몸이 가는 방향에서 조금 바깥으로 열어 뒤꿈치 충격 줄이기'
      },
      {
        name: '강한 스매시 받아내기 — 낮게, 뒤로 끌어',
        method: '짝이 세게 내려치는 스매시만 계속 받습니다. 서서 맞서지 말고 무릎을 굽혀 자세를 낮춘 뒤, 공이 라켓에 닿는 순간 라켓을 살짝 뒤로 빼며 힘을 빼서 흡수하듯 받아 넘기세요. 어깨 높이에서 맞으면 힘에 밀려 공이 뜨니, 라켓은 허리 아래에서 시작합니다.',
        sets: vol('개', [10, 12, 15, 15, 20, 20, 25], [3, 3, 3, 4, 4, 4, 5]),
        point: '자세 낮추고 시작 · 맞는 순간 라켓을 뒤로 살짝 빼며 흡수 · 네트 위로 높게 넘기기'
      }
    ],
    '네트': [
      {
        name: '네트 킬 정확도',
        method: '높게 뜬 셔틀을 아래로 찍어 마무리. 힘 조절이 핵심(강한 킬은 아웃이 늘어납니다).',
        sets: vol('회', [10, 12, 15, 15, 20, 20, 25], [2, 3, 3, 3, 4, 4, 4]),
        point: '팔꿈치 앞에서 짧게, 라켓 면만'
      },
      {
        name: '네트 앞 푸시',
        method: '네트에서 밀어 상대 미드코트 빈 곳으로. 복식에서 리프트 대신 쓰는 공격적 선택입니다.',
        sets: vol('회', [10, 12, 15, 15, 20, 20, 20], [2, 3, 3, 4, 4, 4, 4]),
        point: '라켓을 세우고 앞으로 밀기'
      },
      {
        name: '전위 네트 커버',
        method: '파트너가 뒤에서 공격할 때 전위가 네트를 지키며 좌우로 따라 움직입니다. 채널 어택(공격 방향 쪽으로 붙기) 연습.',
        sets: vol('분', [1, 1, 2, 2, 2, 3, 3], [2, 3, 3, 3, 4, 4, 4]),
        point: '라켓은 네트 높이, 발은 살짝 뜨게'
      }
    ],
    '로테이션': [
      {
        name: '좌우 ↔ 전후 전환',
        method: '리프트가 뜨면 좌우(수비), 공격이 시작되면 전후(공격)로 바뀌는 기본 약속을 반복합니다. BWF·배드민턴잉글랜드가 모두 강조하는 복식의 기본형입니다.',
        sets: vol('회', [8, 10, 12, 15, 15, 20, 20], [2, 3, 3, 3, 4, 4, 4]),
        point: '셔틀 높이를 보고 둘이 동시에 움직이기'
      },
      {
        name: '공격 후 따라 들어가기',
        method: '뒤에서 스매시한 사람이 앞으로 들어가고, 전위가 반대쪽으로 비켜주는 로테이션.',
        sets: vol('랠리', [4, 6, 6, 8, 8, 10, 10], [2, 3, 3, 3, 4, 4, 4]),
        point: '파트너가 비켜줄 공간을 먼저 만들기'
      },
      {
        name: '수비 리프트 코스 규칙',
        method: '스트레이트 공격에는 크로스 리프트, 크로스 공격에는 스트레이트 리프트로 상대를 흔드는 규칙을 정해 랠리합니다.',
        sets: vol('랠리', [4, 6, 8, 8, 10, 10, 12], [2, 2, 3, 3, 3, 4, 4]),
        point: '받은 방향 반대로 올리기'
      }
    ]
  };

  var BASICS = [
    {
      name: '기본 스트록 10분',
      method: '클리어·드롭·스매시를 20개씩. 오늘 컨디션에 맞춰 강도만 조절하세요.',
      sets: { '초보용': '10분', '일반부': '10분', '상급': '10분', '선수부': '10분' },
      point: '폼이 무너지면 개수보다 정확도'
    },
    {
      name: '벽치기 100회',
      method: '벽을 상대로 드라이브·헤어핀을 섞어 칩니다. 파트너가 없어도 됩니다.',
      sets: { '초보용': '50회 × 2세트', '일반부': '100회', '상급': '150회', '선수부': '200회' },
      point: '라켓을 몸 가까이, 손목은 부드럽게'
    }
  ];

  /* ---------- 급수별 플랜 ----------
   * 같은 드릴이라도 급수에 따라 목표·횟수·게임 형식이 달라야 합니다.
   * (BWF Level 1 Module 3의 '단순→복잡, 느림→빠름, 예측→비예측' 진행 원칙) */
  var GRADE_PLANS = {
    '초심': {
      focus: '기본 스트록 모양과 발 디딤',
      volume: '주 2회 · 회당 60~70분 (게임은 7점 단축)',
      rules: [
        '클리어·드롭·헤어핀을 한 번에 하나씩, 폼이 무너지면 개수를 줄이기',
        '풋워크는 6방향을 천천히, 소리 나지 않게',
        '게임은 5~7점 단축으로 자주, 랠리 10개 목표'
      ]
    },
    'D조': {
      focus: '리시브 안정 + 헤어핀/리프트 선택',
      volume: '주 2~3회 · 회당 70~80분 (게임 11점)',
      rules: [
        '서브는 숏서브 위주, 네트 위 10cm 목표',
        '헤어핀과 리프트를 미리 정하고 치기',
        '한 번에 20개씩 끊어 정확도 기록하기'
      ]
    },
    'C조': {
      focus: '드라이브 싸움 + 복식 좌우/전후 전환',
      volume: '주 3회 · 회당 90분',
      rules: [
        '드라이브 3구 안에 공격으로 바꾸기',
        '리프트가 뜨면 둘이 동시에 좌우 수비로',
        '복식 서브는 몸쪽만 반복하지 말고 직선·대각을 같은 자세로 섞기',
        '주 1회는 21점제 실전 2경기'
      ]
    },
    'B조': {
      focus: '공격 전환 속도와 코스',
      volume: '주 3~4회 · 회당 95~105분',
      rules: [
        '스매시 후 2보 전진 로테이션 반복',
        '수비에서는 블록·드라이브로 공격권 되찾기',
        '상대 약점(백핸드 뒤, 몸쪽) 한 곳을 정해 공략'
      ]
    },
    'A조': {
      focus: '3구 패턴과 결정구',
      volume: '주 4회 · 회당 110분 + 웨이트 2회',
      rules: [
        '서브·리시브 3~4구 패턴을 세트로 정해 두기',
        '드라이브 싸움에서 방향을 미리 숨기기',
        '스플릿 스텝은 상대 타구 순간 — 복귀는 베이스 근처(50cm 안팎), 스탠스는 신장의 절반',
        '연속 스매시 뒤 네트 마무리까지 한 흐름으로'
      ]
    },
    '선수부': {
      focus: '전술 운용 + 체력 배분',
      volume: '주 5~6회 · 회당 120분 (세트 플레이 포함)',
      rules: [
        '상대 유형별 플랜 A/B를 경기 전에 정하기',
        '3세트 대비 인터벌(30초~1분) 훈련 포함',
        '훈련 후 냉각·스트레칭 15분은 생략하지 않기'
      ]
    },
    '자강': {
      focus: '경기 운영과 결정력',
      volume: '주 5~6회 · 회당 120분+ (경기·분석 포함)',
      rules: [
        '경기 영상/기록으로 실점 패턴 3개만 뽑아 교정',
        '결정구 1개를 정해 압박 상황에서도 쓰기',
        '주 1회는 완전 휴식 또는 가벼운 회복 세션'
      ]
    }
  };

  /* ---------- 전술 노트 ----------
   * 종목별로 실제 경기에서 바로 쓰는 3구 패턴·로테이션·드라이브 싸움.
   * [BWF1] Module 8, [BE1] 복식 포메이션을 한국 코트 용어로 정리했습니다. */
  var TACTICS = {
    '단식': [
      '서브는 낮게 중앙으로(각도 줄이기), 가끔 플릭으로 타이밍 흔들기 (BWF 단식 서브)',
      '리시브는 네트 앞으로 받아 리프트를 유도한 뒤 공격, 낮게 오면 리프트로 뒤 코너에 깊게 — ' + PRO_DRIVE.first + ' (' + PRO_DRIVE.source + ')',
      '상대를 백핸드 후위로 길게 밀면 체공 시간이 벌어져 내가 베이스로 돌아와 스플릿 스텝을 준비할 시간이 생깁니다 — 뒤로 몰린 상대에게 백핸드 후위를 한 번 더',
      '중립 상황은 스트레이트 위주로 안전하게, 상대가 회복을 못 하면 긴 대각선으로 이동시키기',
      '공격 기회(짧은 리프트)에는 빠르게 뒤로 들어가 아래로, 압박이 세면 베이스를 앞으로',
      '뒤로 밀렸을 때는 억지 스매시보다 깊은 클리어·풀드 드롭으로 랠리 재정비'
    ],
    '복식': [
      '수비에서 공격으로 뒤집을 땐 먼저 공을 세게 한 번 쳐서 상대를 뒤로 밀리게 만들고, 그다음 코스를 틀거나 짧게 놓아 빈틈을 노리세요 — 밀기 전에 방향부터 바꾸면 앞을 지키는 상대에게 걸립니다',
      '숏서브는 T자 부근, 서브 후 전위는 네트를 지키고 후위는 미드/후방 커버 (BWF 복식 서브). 몸쪽만 반복하면 읽힙니다 — 국내 국가대표 분석에서 몸쪽 서브 ' + rng(DOUBLES_SERVE.bodyPct, '%') + '인 조의 서브 실점이 ' + rng(DOUBLES_SERVE.lossPct, '%') + '였습니다',
      '리시브는 네트 앞으로 차지하기. 숏 드라이브 ' + rng(DOUBLES_RECEIVE.shortDrivePct, '%') + '·드라이브 ' + rng(DOUBLES_RECEIVE.drivePct, '%') + '·헤어핀 ' + rng(DOUBLES_RECEIVE.hairpinPct, '%') + '에 몰리지 말고 구질·코스(중앙/대각/직선)를 섞기 — ' + PRO_DRIVE.first + ' (' + PRO_DRIVE.source + ')',
      '공격은 전후(공격) / 수비는 좌우(수비). 셔틀 높이를 보고 둘이 동시에 바꾸기',
      '전위는 공격 방향 쪽으로 붙는 채널 어택 — 스트레이트·중앙 공격으로 2대1 만들기',
      '수비에서는 블록·드라이브로 앞으로 나가 주도권 회수, 리프트는 스트레이트 공격엔 크로스로 — 코스를 예측한 수비는 앞에서 짧게 잡아 압박하고, 예측 못 한 공은 몸 쪽 뒤로 살짝 당겨 시간을 벌고 여유롭게 받아치기. 상대 스매시가 세게 내려오면 서서 맞서지 말고 자세를 낮춰 공을 뒤로 끌어 흡수하듯 받아 넘기기',
      '드라이브 싸움에서는 중앙(두 선수 사이)과 몸쪽을 먼저 겨냥 — 포핸드 드라이브는 ' + PRO_DRIVE.finger + ' ' + PRO_DRIVE.push + ', 툭 끊어 치지 않기 (' + PRO_DRIVE.source + ')'
    ],
    '혼합복식': [
      '여성 선수는 전위·미드, 남성 선수는 미드·후위를 맡아 전위에서 결정하는 구조 (BWF 혼합복식)',
      '남성 서브 시 여성은 네트 옆에 붙어 리턴 커버, 여성 서브 시 남성은 중앙에서 대기',
      '여성 리시브는 네트로 붙어 전위 장악, 남성 리시브는 뒤로 밀어 공격 준비',
      '상대 여성 선수 쪽으로 공격을 몰아 전위 우위를 만들기'
    ]
  };

  /* ---------- 워밍업 / 정리운동 ----------
   * [PHOM25] PreventiBad(청소년 배드민턴 예방 워밍업)가 부상을 70% 줄인 RCT,
   * [BWF1] Module 9의 워밍업·쿨다운 원칙을 10~15분으로 압축했습니다. */
  var WARMUP = [
    '가벼운 조깅 2분 + 팔·어깨 돌리기(앞뒤 10회씩)',
    '동적 스트레칭: 다리 앞뒤 흔들기, 런지 워크 10보, 발목 돌리기 10회씩',
    '스플릿스텝 리듬 20회 + 사이드 스텝 10m 왕복 2회',
    '셔틀 랠리 3분(클리어→드롭→드라이브 순서로 강도 올리기)',
    '점프 착지 5회(무릎 부드럽게, 상체 살짝 앞으로) — 점프 많은 날은 필수',
    '마무리: 30초 이상 천천히 걷기 + 종아리·햄스트링·어깨 스트레칭 각 30초'
  ];

  /* ---------- 근거 기반 부상 예방 워밍업 ----------
   * [PHOM25] PreventiBad RCT(유소년 273명·8주)에서 부상 70% 감소(IRR 0.30, 4.07→1.23건/1,000시간).
   * [MARC24]·[PENG25] 하체 부상 52.15%, 방향 전환 시 발목 염좌 23.5%·슬개건병증 20.3%,
   *          우세측 어깨 25.5%, 준비운동 빈도 ↑ → 부상 ↓(ρ = -0.273, p < 0.001).
   * 그래서 통증 부위에 맞는 신경근 항목을 고르고, 없으면 하체 기본(발목·무릎)으로 잡습니다. */
  var PREVENT = {
    lowerBodyPct: 52.15,        /* [MARC24] 하체 부상 비중 */
    sprainPct: 36.06,           /* [MARC24] 염좌 비중 */
    ankleSprainPct: 23.5,       /* [PENG25] 발목 염좌 */
    patellarPct: 20.3,          /* [PENG25] 슬개건병증 */
    shoulderPct: 25.5,          /* [PENG25] 우세측 어깨 */
    warmupRho: -0.273,          /* [PENG25] 준비운동 빈도 ↔ 부상 빈도 (Spearman) */
    preventiBadPct: 70,         /* [PHOM25] 부상 감소율 */
    controlPer1000h: 4.07,
    programPer1000h: 1.23,
    irr: 0.30
  };
  var PREVENT_SRC = 'Phomsoupha et al., J Sports Sci 43(5):440-447, 2025 (PreventiBad, DOI 10.1080/02640414.2025.2461931) · ' +
    'Marchena-Rodríguez et al., Res Sports Med, 2024 (DOI 10.1080/15438627.2024.2351964) · ' +
    'Pengked et al., Electron J Gen Med 22(1):em629, 2025 (DOI 10.29333/ejgm/15917)';
  var PREVENT_SRC_SHORT = 'Phomsoupha 2025 J Sports Sci (부상 70%↓) · Marchena-Rodríguez 2024 Res Sports Med · Pengked 2025 EJGM';

  /* 워밍업 항목 — 부위별 1개씩, 이름은 짧게·방법은 한 줄로 */
  var WARM_ITEMS = {
    base: {
      name: '전신 동적 예열', area: '전신', min: 2,
      how: '다리 앞뒤 흔들기 10회씩 · 런지 워크 6보 · 팔·어깨 원 그리기 10회'
    },
    '발목': {
      name: '발목 균형 감각', area: '발목', min: 2,
      how: '한 발 서기 30초 × 2, 눈 감고 15초 × 2 — 접질림은 방향 전환에서 가장 많아요(발목 접질림 23.5%)'
    },
    '무릎': {
      name: '한 발 착지 · 감속 런지', area: '무릎', min: 2,
      how: '가볍게 뛰어 한 발 착지 후 3초 버티기 좌우 5회 + 앞 런지 후 2초 정지 5회(무릎 힘줄 통증 20.3%)'
    },
    '어깨': {
      name: '팔 바깥 돌리기 · 어깨 날개 고정', area: '어깨', min: 2,
      how: '밴드로 3초 천천히 버티며 팔 바깥으로 돌리기(어깨 브레이크) 12회 × 2 + 벽에 팔 붙여 밀기 10회 × 2 — 주로 쓰는 어깨 부상이 25.5%예요'
    },
    '팔꿈치': {
      name: '팔뚝·손목 예열', area: '팔꿈치', min: 2,
      how: '손목 굽히기·펴기 10회씩 + 가벼운 손목 펴기 15회 — 그립 힘은 빼고 가볍게'
    },
    '손목': {
      name: '손목 풀기', area: '손목', min: 2,
      how: '손목 원 그리기 양방향 10회씩 + 손목 앞뒤 20초 × 2, 라켓을 쥔 채로 가볍게'
    },
    '허리': {
      name: '엉덩이 접기 · 등 돌리기', area: '허리', min: 2,
      how: '고양이-소 10회 + 엉덩이를 뒤로 빼며 숙이기 10회 + 등 돌리기 좌우 8회 — 허리를 굽혀 숙이지 않기'
    },
    '목': {
      name: '턱 당기기 · 등 풀기', area: '목', min: 2,
      how: '턱 당기기 10회 × 2 + 고개 천천히 좌우 10초씩 + 어깨 뒤로 모으기 10회'
    },
    '아킬레스건': {
      name: '종아리 · 발목 예열', area: '아킬레스건', min: 2,
      how: '벽 짚고 종아리 스트레칭 20초 × 2(무릎 펴고/굽히고) + 발목 돌리기 10회씩 — 아침 첫발이 뻣뻣하면 특히'
    }
  };

  /* 종목에 맞는 마지막 1분 — 코트 동작을 미리 한 번 돌립니다 */
  function warmClose(discipline) {
    var key = disciplineKey(discipline);
    if (key === '단식') {
      return {
        name: '코트 동작 예열', area: '종목', min: 2,
        how: '전·후위 코너 8~12초 셔틀 10구 — 단식은 앞뒤 이동 비중이 커서 다리 예열이 곧 경기력입니다'
      };
    }
    return {
      name: '코트 동작 예열', area: '종목', min: 2,
      how: '전위 연타·좌우 드라이브 10구 — 복식은 짧은 랠리를 자주 치니 발목·손목을 미리 깨워 두세요'
    };
  }

  /* preventionWarmup(painList, discipline)
   *   → 코트 들어가기 전 8분 · 항목 4개(전신 예열 → 통증 부위 2개 → 종목 예열)
   * 통증이 없으면 발목·무릎(하체 기본)으로 채웁니다. 같은 입력이면 같은 결과. */
  function preventionWarmup(painList, discipline) {
    var pains = (painList || []).filter(function (p) { return p && WARM_ITEMS[p]; });
    var picked = [], used = {};
    pains.forEach(function (p) {
      if (picked.length >= 2 || used[p]) return;
      used[p] = 1;
      picked.push(p);
    });
    /* 하체 부상이 전체의 52.15% — 부족한 자리는 발목 → 무릎 순서로 */
    ['발목', '무릎'].forEach(function (p) {
      if (picked.length >= 2 || used[p]) return;
      used[p] = 1;
      picked.push(p);
    });

    var items = [WARM_ITEMS.base];
    picked.slice(0, 2).forEach(function (p) { items.push(WARM_ITEMS[p]); });
    items.push(warmClose(discipline));

    var minutes = 0;
    var out = items.map(function (it) {
      minutes += it.min;
      return { name: it.name, how: it.how, area: it.area, min: it.min };
    });

    var areas = picked.slice(0, 2);
    var reason;
    if (pains.length) {
      var lower = areas.some(function (a) { return a === '발목' || a === '무릎' || a === '아킬레스건'; });
      var upper = areas.some(function (a) { return a === '어깨' || a === '팔꿈치' || a === '손목'; });
      reason = areas.join('·') + ' 준비를 넣었어요. ' +
        (lower ? '방향 전환에서 발목 접질림(' + PREVENT.ankleSprainPct + '%)·무릎 힘줄 통증(' + PREVENT.patellarPct +
          '%)이 많이 나고, 부상의 절반 이상(' + Math.round(PREVENT.lowerBodyPct) + '%)이 다리예요. ' : '') +
        (upper ? '주로 쓰는 어깨 부상이 ' + PREVENT.shoulderPct + '%나 돼요. ' : '') +
        '준비운동을 자주 할수록 부상이 적었어요.';
    } else {
      reason = '오늘 통증이 없어 다리 기본으로 잡았어요. 부상의 절반 이상이 다리이고, ' +
        '8주 예방 워밍업으로 부상이 ' + PREVENT.preventiBadPct + '% 줄었어요(같은 시간에 ' + PREVENT.controlPer1000h + '건 → ' +
        PREVENT.programPer1000h + '건).';
    }
    return {
      title: '코트 전 예방 워밍업',
      minutes: minutes,
      label: minutes + '분',
      areas: areas,
      items: out,
      reason: reason,
      source: PREVENT_SRC,
      sourceShort: PREVENT_SRC_SHORT,
      stats: PREVENT
    };
  }

  /* ---------- 운동 후 5분 종아리·아킬레스 쿨다운 (bm-v1.91.0) ----------
   * [INGLE25] 동호인 배드민턴 선수 158명 단면조사 — 26.6%(42명)가 종아리 근육이 뻣뻣해
   *   발목을 위로 당기는 각도(배측굴곡)가 제한됐습니다. 이 뻣뻣함은 발목 생체역학을 바꿔
   *   아킬레스건 병증·발목 부상 위험을 올립니다.
   *   경기 전 웜업(r = -0.006, p > 0.05)보다 경기 후 쿨다운·종아리 스트레칭(r = -0.890, p < 0.05)이
   *   뻣뻣함과 훨씬 강하게 이어졌습니다 → 웜업만 하고 끝내면 쿨다운 몫이 그대로 남습니다.
   * [FAHL02] 스웨덴 엘리트 선수 66명 중 32%(21명)가 최근 5년 안에 아킬레스건 부위 통증을 겪었고,
   *   겪은 선수는 주당 총 훈련 시간(전체·배드민턴·지구력·근력)이 유의하게 많았습니다
   *   → 주간 누적 훈련량이 많을수록 아킬레스건 부하가 쌓입니다.
   * 화면에는 '동호인 네 명 중 한 명', '웜업보다 쿨다운' 같은 쉬운 말만 쓰고 수치는 stats에 둡니다. */
  var CALF = {
    tightN: 158,               /* [INGLE25] 동호인 단면조사 표본 */
    tightPct: 26.6,            /* [INGLE25] 종아리 뻣뻣함 26.6% */
    tightCount: 42,
    cooldownR: -0.89,          /* [INGLE25] 쿨다운 ↔ 종아리 뻣뻣함 */
    warmupR: -0.006,           /* [INGLE25] 웜업 ↔ 종아리 뻣뻣함(유의하지 않음) */
    achillesN: 66,             /* [FAHL02] 엘리트 선수 66명 */
    achillesPct: 32,           /* [FAHL02] 아킬레스건 부위 통증 32% */
    achillesCount: 21,
    cooldownMin: 5,            /* 마무리 쿨다운 5분 */
    longMinutes: 60,           /* 60분 이상이면 쿨다운 팁 */
    hardIntensity: 8,          /* 강도 10점 중 8 이상 = 고강도(기존 하지 피로 기준과 동일) */
    items: [
      {
        name: '벽 짚고 종아리 스트레칭 (무릎 펴고)',
        how: '벽을 짚고 한 발을 뒤로 딛어 뒤꿈치를 바닥에 붙인 채 몸을 앞으로 — 무릎을 편 채 30초, 좌우 2번씩.',
        min: 2
      },
      {
        name: '가자미근 스트레칭 (무릎 굽히고)',
        how: '같은 자세에서 뒷무릎만 살짝 굽히면 발목 아래 깊은 종아리가 늘어나요 — 30초씩 좌우 2번.',
        min: 2
      },
      {
        name: '계단 끝 뒤꿈치 내리기 · 발목 돌리기',
        how: '계단 모서리에 앞발을 걸치고 뒤꿈치를 천천히 아래로 10회, 이어 발목을 안·밖으로 10회씩.',
        min: 1
      }
    ]
  };
  var CALF_STATS = {
    tightN: CALF.tightN, tightPct: CALF.tightPct, tightCount: CALF.tightCount,
    cooldownR: CALF.cooldownR, warmupR: CALF.warmupR,
    achillesN: CALF.achillesN, achillesPct: CALF.achillesPct, achillesCount: CALF.achillesCount,
    cooldownMin: CALF.cooldownMin, longMinutes: CALF.longMinutes, hardIntensity: CALF.hardIntensity
  };
  var CALF_SRC = 'Ingle et al., Sri Ramachandra J Health Sci 5(2):65-70, 2025 (DOI 10.25259/srjhs_14_2025) · ' +
    'Fahlström et al., Am J Sports Med 30(1):51-54, 2002 (DOI 10.1177/03635465020300012201)';
  var CALF_SRC_SHORT = '참고 논문 · Ingle 2025 Sri Ramachandra J Health Sci · Fahlström 2002 Am J Sports Med';
  /* 쿨다운이 필요한 부위 — 통증 칩에 있는 '발목·아킬레스건'과 기록에 남을 수 있는 '종아리·발' */
  var CALF_AREAS = ['발목', '아킬레스건', '종아리', '발'];

  /* coolDown(painList, ctx)
   *   → { on, level, title, label, minutes, items, reason, advice, note, source, sourceShort, stats }
   * 발목·종아리·아킬레스건 통증이 있거나, 60분 이상·강도 8 이상으로 친 날에 켜집니다.
   * 같은 입력이면 항상 같은 결과 (순수 함수) */
  function coolDown(painList, ctx) {
    ctx = ctx || {};
    var pains = (painList || []).filter(Boolean);
    var calfPain = pains.filter(function (p) { return CALF_AREAS.indexOf(p) >= 0; });
    var minutes = ctx.minutes == null ? null : Number(ctx.minutes);
    var intensity = ctx.intensity == null ? null : Number(ctx.intensity);
    var zone = (ctx.load && ctx.load.zone) || '';
    var longDay = minutes != null && minutes >= CALF.longMinutes;
    var hardDay = intensity != null && intensity >= CALF.hardIntensity;
    /* 주간 누적 훈련량이 평소보다 높은 주 — 아킬레스건 부하가 겹치는 구간 */
    var heavyWeek = zone === 'spike' || zone === 'watch';
    var on = calfPain.length > 0 || longDay || hardDay;
    var level = calfPain.length ? 'pain' : (longDay || hardDay ? 'load' : '');

    var reason = '';
    if (level === 'pain') {
      reason = '오늘 ' + calfPain.join('·') + ' 쪽이 불편하다고 남겼어요. 배드민턴 동호인 네 명 중 한 명은 종아리가 뻣뻣해 발목을 위로 당기는 각도가 줄어 있고, 그대로 계속 뛰면 발목이 바뀌면서 아킬레스건에 부담이 몰려요. 운동 끝나고 5분 종아리 스트레칭을 남겨 두세요.' +
        (heavyWeek ? ' 이번 주 훈련량이 평소보다 많아 아킬레스 부하가 겹친 주예요.' : '');
    } else if (level === 'load') {
      reason = (longDay ? '오늘 ' + minutes + '분' : '오늘 강도 ' + intensity) + '으로 길거나 세게 친 날이에요. 웜업은 열심히 해도 운동 후 쿨다운을 건너뛰면 종아리 뻣뻣함이 그대로 쌓여요 — 웜업보다 경기 후 종아리 스트레칭이 뻣뻣함 예방에 훨씬 크게 이어졌어요.' +
        (heavyWeek ? ' 이번 주 훈련량이 이미 높으니 마무리 5분을 빼먹지 마세요.' : '');
    }

    var advice = '';
    if (calfPain.length) {
      /* 2026-12-19 18:00 점검 — 오늘 고른 부위가 발목뿐일 때 '아킬레스건은…' 문구가 다른 부위 처방처럼
       * 보이지 않게, 실제로 고른 부위 이름으로 적습니다(아킬레스건이 있으면 예전 문구 그대로). */
      var calfWord = calfPain.indexOf('아킬레스건') >= 0 ? '아킬레스건' : calfPain.join('·');
      advice = (heavyWeek ? '이번 주 누적 훈련량이 많아요 — ' : '') +
        calfWord + '은 주당 훈련 시간이 많을수록 통증이 늘었어요. 오늘은 강도를 한 칸 낮추고 점프·급정지 개수를 줄이세요.';
    } else if (heavyWeek) {
      advice = '이번 주 훈련량이 이미 높아요 — 오늘은 강도를 한 칸 낮추고 마무리 5분을 꼭 남기세요.';
    }

    var items = on ? CALF.items.map(function (it) {
      return { name: it.name, how: it.how, min: it.min };
    }) : [];

    return {
      on: on,
      level: level,
      title: '운동 후 5분 종아리·아킬레스 쿨다운',
      label: CALF.cooldownMin + '분',
      minutes: CALF.cooldownMin,
      areas: calfPain.slice(),
      heavyWeek: heavyWeek,
      longDay: longDay,
      hardDay: hardDay,
      items: items,
      reason: reason,
      advice: advice,
      /* 처방(스트레칭·회복)에 한 줄로 들어가는 문장 */
      stretchLine: '운동 끝나고 5분 — 벽 짚고 종아리 스트레칭(무릎 펴고·굽히고) 30초씩 좌우 2번 + 계단 끝 뒤꿈치 내리기 10회. 웜업보다 이 마무리 5분이 종아리 뻣뻣함을 막는 데 훨씬 크게 이어졌어요.',
      note: '웜업만 하고 끝내면 종아리 뻣뻣함이 그대로 남아요. 운동 후 5분이면 충분하니 코트에서 나오기 전에 꼭 하고 나오세요.',
      source: CALF_SRC,
      sourceShort: CALF_SRC_SHORT,
      stats: CALF_STATS
    };
  }

  /* ---------- 수분 · 체온 (연속 경기에서 땀으로 빠지는 만큼) (bm-v1.101.0) ----------
   * [PANG25] 30분 단식 두 경기를 연속으로 치면 경기 시간의 46%·31%를 심부 체온 38.5℃ 이상에서 보냈고,
   *   경기 중 물(484·465mL)이 땀(566·497mL)을 거의 채워 탈수를 체중 1% 아래로 지킨 날은 스트로크 수가
   *   오히려 늘었습니다. → 땀으로 빠지는 만큼 쉬는 시간에 나눠 마시는 게 후반 수행력의 기본입니다.
   * [ABIAN14] 실제 대회에서 발한량은 시간당 1L 안팎(1.04 / 0.98 L/h)이었고, 재수분으로 탈수를 1% 미만으로
   *   지켜도 연속 라운드에서 점프 높이는 2~3cm 줄었습니다. → 물을 채워도 후반 점프 개수는 미리 줄입니다.
   * 조건: 운동 90분 이상 · 강도 8 이상 · 2경기 이상(시합·땀·더위 메모) 중 하나.
   * 화면에는 '시간당 1L 안팎'·'체중 1% 아래'·'한두 모금' 같은 쉬운 말만 쓰고 수치는 stats에 둡니다. */
  var HYDRATION = {
    longMinutes: 90,              /* 90분 이상이면 수분 카드 */
    hardIntensity: 8,             /* 강도 10점 중 8 이상 */
    manyGames: 2,                 /* 하루 2경기 이상 */
    longHours: 2,                 /* 2시간 이상이면 전해질 한 줄 */
    sweatLPerHour: 1.0,           /* [ABIAN14] 1.04 / 0.98 L/h */
    sweatMlPerMatch: [497, 566],  /* [PANG25] 30분 경기당 땀 손실 */
    intakeMlPerMatch: [465, 484], /* [PANG25] 같은 경기 중 섭취 */
    dehydrationPct: 1,            /* [ABIAN14] 탈수 1% 미만 유지 */
    coreHighC: 38.5,              /* [PANG25] 심부 체온 38.5℃ 이상 구간 */
    coreHighPct: [31, 46],        /* [PANG25] 2경기 / 1경기 비율 */
    jumpDropCm: 2.7,              /* [ABIAN14] 37.51 → 34.82cm */
    /* 메모에 이런 말이 있으면 '시합·더위'로 봅니다 */
    words: ['시합', '대회', '연속 경기', '2경기', '두 경기', '연속으로', '땀', '더위', '무더위', '폭염', '체전']
  };
  var HYDRATION_STATS = {
    longMinutes: HYDRATION.longMinutes, hardIntensity: HYDRATION.hardIntensity,
    manyGames: HYDRATION.manyGames, longHours: HYDRATION.longHours,
    sweatLPerHour: HYDRATION.sweatLPerHour, sweatMlPerMatch: HYDRATION.sweatMlPerMatch.slice(),
    intakeMlPerMatch: HYDRATION.intakeMlPerMatch.slice(), dehydrationPct: HYDRATION.dehydrationPct,
    coreHighC: HYDRATION.coreHighC, coreHighPct: HYDRATION.coreHighPct.slice(), jumpDropCm: HYDRATION.jumpDropCm
  };
  var HYDRATION_SRC = 'Pang et al., Int J Sports Physiol Perform 20(12):1647-1653, 2025 (DOI 10.1123/ijspp.2024-0428) · ' +
    'Abián-Vicén et al., PLoS ONE 7(5):e37821, 2012 (DOI 10.1371/journal.pone.0037821) · ' +
    'Abián-Vicén et al., Int J Sports Physiol Perform 9(4):689-694, 2014 (DOI 10.1123/ijspp.2013-0269)';
  var HYDRATION_SRC_SHORT = '참고 논문 · Pang 2025 IJSPP (땀 566mL·탈수 1%↓) · Abián-Vicén 2014 IJSPP (1.04L/h · 후반 점프↓)';

  /* hydrationGuide(ctx)
   *   ctx: { minutes, intensity, games, note }
   *   → { on, level:'match'|'hard'|'long', title, label, reason, brief, tips, electrolyte, rehabLine, source, sourceShort, stats }
   * 무작위 없음 — 같은 입력이면 항상 같은 결과(순수 함수). */
  function hydrationGuide(ctx) {
    ctx = ctx || {};
    var minutes = ctx.minutes == null ? null : Number(ctx.minutes);
    var intensity = ctx.intensity == null ? null : Number(ctx.intensity);
    var games = Number(ctx.games || 0);
    var note = String(ctx.note || '');
    var longDay = minutes != null && minutes >= HYDRATION.longMinutes;
    var hardDay = intensity != null && intensity >= HYDRATION.hardIntensity;
    var manyGames = games >= HYDRATION.manyGames;
    var word = '';
    for (var i = 0; i < HYDRATION.words.length; i++) {
      if (HYDRATION.words[i] && note.indexOf(HYDRATION.words[i]) >= 0) { word = HYDRATION.words[i]; break; }
    }
    var matchDay = manyGames || !!word;
    var on = longDay || hardDay || matchDay;
    var level = matchDay ? 'match' : (hardDay ? 'hard' : (longDay ? 'long' : ''));
    var long2h = minutes != null && minutes >= HYDRATION.longHours * 60;

    var why = [];
    if (longDay) why.push(minutes + '분');
    if (manyGames) why.push(games + '경기');
    if (hardDay) why.push('강도 ' + intensity);
    if (!manyGames && word) why.push(word + ' 메모');

    var reason = '';
    if (on) {
      reason = '오늘 ' + (why.length ? why.join(' · ') + ' — ' : '') +
        '땀이 많이 빠지는 날이에요. 배드민턴은 시간당 1L 안팎으로 땀이 빠져서, 11점 60초·세트 사이 120초 쉬는 시간마다 ' +
        '한두 모금씩 나눠 마시면 탈수를 체중 1% 아래로 막을 수 있어요. 그게 후반 점프를 지키는 기본이에요.';
    }

    var tips = on ? [
      '쉬는 시간마다 한두 모금 — 30분 경기에 물 500mL 안팎이면 땀으로 빠진 만큼을 거의 채울 수 있었어요. 한 번에 벌컥 마시면 배가 부대껴 풋워크가 무거워집니다.',
      '운동 전후 체중을 재 보세요 — 줄어든 1kg이면 물 1L를 더 마시면 됩니다. 내 땀 양은 사람마다 달라서 이 방법이 제일 정확해요.',
      '체육관이 더우면 경기 절반 가까이 체온이 38.5℃ 위로 올라가요 — 쉬는 시간에 목·손목을 젖은 수건이나 물로 식히면 후반이 한결 가벼워집니다.',
      '연속 라운드를 치면 물을 채워도 점프 높이가 2~3cm쯤 떨어져요 — 후반엔 점프 스매시 개수를 미리 줄이세요.'
    ] : [];

    var electrolyte = long2h
      ? '2시간 넘게 치는 날은 물만으로 부족해요 — 소금기 있는 스포츠음료나 소금 한 꼬집을 함께 드세요.'
      : '';

    return {
      on: on,
      level: level,
      title: '수분 · 체온 관리',
      label: '시간당 1L',
      minutes: minutes == null ? '' : minutes,
      games: games,
      longDay: longDay,
      hardDay: hardDay,
      matchDay: matchDay,
      long2h: long2h,
      word: word,
      reason: reason,
      /* 진단 목록에 들어가는 한 줄 */
      brief: on
        ? '시간당 1L 안팎으로 땀이 빠지는 날이에요. 11점·세트 사이 쉬는 시간에 한두 모금씩 나눠 마셔 탈수를 체중 1% 아래로 막으세요.'
        : '',
      tips: tips,
      electrolyte: electrolyte,
      /* 회복(맞춤처방)에 한 줄로 들어가는 문장 */
      rehabLine: '쉬는 시간마다 물 한두 모금 — 11점 60초·세트 사이 120초에 나눠 마시고, 90분이면 1L 안팎을 채우세요.',
      source: HYDRATION_SRC,
      sourceShort: HYDRATION_SRC_SHORT,
      stats: HYDRATION_STATS
    };
  }

  /* ---------- 경기 사이 회복·보충 (bm-v1.151.0) ----------
   * 대회 날은 한 번에 2~4경기를 치릅니다. 다음 경기까지 남는 25분 안팎을 어떻게 쓰는지가
   * 다음 경기의 다리와 연료를 정합니다. 수분 카드가 '마시는 것'을 맡으므로, 이 카드는
   * '먹는 것(탄수화물) · 다리 올리기 · 다시 깨우기'만 맡습니다.
   * [THOMAS16] Thomas D.T., Erdman K.A., Burke L.M., <Nutrition and Athletic Performance>,
   *   Med Sci Sports Exerc 48(3):543-568, 2016 (DOI: 10.1249/MSS.0000000000000852)
   *   — 미국스포츠의학회(ACSM)·영양학회(AND)·캐나다영양사(DC) 공동 포지션.
   *   경기·훈련 1~4시간 전 탄수화물 1~4 g/kg, 1~2.5시간 이어지는 운동 중 30~60 g/h,
   *   회복이 8시간 안이면 1.0~1.2 g/kg/h를 첫 4~6시간 동안. 고지방·고섬유 음식은 위장 부담.
   * [PANG25]·[ABIAN14] 수분 카드와 같은 두 논문 — 연속 경기에서 물을 채워도 후반 점프 높이가
   *   37.51 → 34.82cm(약 2.7cm)로 떨어졌습니다. 그래서 '물은 채웠는데 다리가 무거운' 몫을
   *   경기 사이 음식과 다리 올리기로 나눠 다룹니다.
   * 화면에는 그램·kg 대신 '바나나 한 개 + 주먹밥 반 개'처럼 바로 먹을 수 있는 말로 씁니다. */
  var BETWEEN = {
    manyGames: 2,             /* 하루 2경기 이상이면 켜짐 */
    longGames: 3,             /* 3경기 이상이면 '긴 대회 날' */
    longMinutes: 150,         /* 2시간 30분 이상도 긴 대회 날 */
    restMinutes: 25,          /* [PANG25] 경기 사이 휴식 25분 */
    carbPerHourG: '30~60',    /* [THOMAS16] 1~2.5시간 운동 중 */
    recoveryGKgH: '1.0~1.2',  /* [THOMAS16] 회복 8시간 이내 첫 4~6시간 */
    preEventGKg: '1~4',       /* [THOMAS16] 경기 1~4시간 전 */
    preEventHours: '1~4',
    jumpDropCm: 2.7           /* [ABIAN14] 37.51 → 34.82cm */
  };
  var BETWEEN_STATS = {
    manyGames: BETWEEN.manyGames, longGames: BETWEEN.longGames, longMinutes: BETWEEN.longMinutes,
    restMinutes: BETWEEN.restMinutes, carbPerHourG: BETWEEN.carbPerHourG,
    recoveryGKgH: BETWEEN.recoveryGKgH, preEventGKg: BETWEEN.preEventGKg,
    preEventHours: BETWEEN.preEventHours, jumpDropCm: BETWEEN.jumpDropCm
  };
  var BETWEEN_SRC = 'Thomas, Erdman & Burke, Med Sci Sports Exerc 48(3):543-568, 2016 ' +
    '(ACSM·AND·DC 공동 포지션, DOI 10.1249/MSS.0000000000000852) — 경기 1~4시간 전 탄수화물 1~4 g/kg · ' +
    '1~2.5시간 운동 중 30~60 g/h · 회복 8시간 이내 1.0~1.2 g/kg/h · ' +
    'Pang et al., Int J Sports Physiol Perform 20(12):1647-1653, 2025 (DOI: 10.1123/ijspp.2024-0428) · ' +
    'Abián-Vicén et al., Int J Sports Physiol Perform 9(4):689-694, 2014 (DOI: 10.1123/ijspp.2013-0269)';
  var BETWEEN_SRC_SHORT = '참고 논문 · ACSM 2016 영양 포지션 (경기 사이 탄수화물 30~60g) · Pang 2025 IJSPP · Abián-Vicén 2014 IJSPP';

  /* betweenMatches(ctx) → { on, level, games, title, label, steps, reason, brief, note, source, sourceShort, stats }
   *   ctx: { games, minutes, intensity }
   * 하루 2경기 이상일 때만 켜집니다. 같은 입력이면 항상 같은 결과(순수 함수). */
  function betweenMatches(ctx) {
    ctx = ctx || {};
    var games = Number(ctx.games || 0);
    var minutes = ctx.minutes == null ? null : Number(ctx.minutes);
    var out = {
      on: false, level: '', games: games, title: '경기 사이 회복·보충', label: '',
      steps: [], reason: '', brief: '', note: '',
      source: BETWEEN_SRC, sourceShort: BETWEEN_SRC_SHORT, stats: BETWEEN_STATS
    };
    if (!games || games < BETWEEN.manyGames) return out;

    var long = games >= BETWEEN.longGames || (minutes != null && minutes >= BETWEEN.longMinutes);
    var steps = [
      {
        name: '경기 끝나면 3분 걷기', min: 3,
        how: '바로 앉지 말고 라켓을 내려놓고 3분 천천히 걸어 숨을 고릅니다. 젖은 옷은 갈아입어 몸이 식는 걸 막으세요.'
      },
      {
        name: '다리 올리고 10분', min: 10,
        how: '벤치에 눕거나 앉아 다리를 가방·의자보다 높게 올립니다. 종아리·발목을 가볍게 풀어 주고, 다음 경기 10분 전에는 내립니다.'
      },
      {
        name: '다음 경기 60~90분 전 — 탄수화물 30~60g', min: 0,
        how: '바나나 한 개 + 주먹밥 반 개, 또는 스포츠음료 500mL + 에너지바 하나. 한 번에 몰아 먹지 말고 두 번에 나눠 먹고, 기름진 음식은 피하세요.'
      },
      {
        name: '다음 경기 10분 전 — 짧게 다시 깨우기', min: 10,
        how: '스플릿 스텝 10회 · 짧은 랠리 2~3분 · 어깨 돌리기. 몸이 식은 채로 들어가면 첫 5점에서 발이 늦습니다.'
      }
    ];
    if (long) {
      steps.push({
        name: '오늘 다 치고 4시간 안에 — 밥 + 단백질', min: 0,
        how: '대회가 끝나면 4시간 안에 탄수화물과 단백질을 같이 드세요(밥 한 공기 + 고기·달걀). 내일 경기가 또 있으면 이 한 끼가 제일 중요합니다.'
      });
    }

    out.on = true;
    out.level = long ? 'long' : 'multi';
    out.games = games;
    out.label = games + '경기 사이';
    out.steps = steps;
    out.reason = '오늘 ' + games + '경기를 치렀어요. 연속 경기에서는 물을 채워도 후반 점프가 2~3cm쯤 떨어지고, ' +
      '경기 사이에 채운 탄수화물이 다음 경기의 연료가 됩니다. 남는 ' + BETWEEN.restMinutes +
      '분은 다리 올리기와 탄수화물로 쓰세요.';
    out.brief = '경기 사이에는 다리 올리기 10분 + 다음 경기 60~90분 전 탄수화물 30~60g이 다음 경기 첫 5점을 가볍게 합니다.';
    out.note = '하루에 여러 경기를 치르는 대회 기준이에요. 다음 경기까지 1시간 안쪽이면 바나나·음료처럼 가볍게, ' +
      '2시간 넘게 남으면 밥·면으로 드세요. 물은 수분 카드처럼 쉬는 시간마다 한두 모금씩 나눠 마시면 됩니다.';
    return out;
  }

  /* ---------- 정신적 피로 (머리가 지친 날의 반응·판단) (bm-v1.101.0) ----------
   * [CUTSEM19] 정신적으로 지친 상태에서 시각-운동 반응이 약 7% 느려졌고(p < 0.001), 배드민턴 선수도
   *   대조군과 똑같이 느려졌습니다 → 몸이 아니라 머리가 지친 날은 판단이 필요한 기술이 먼저 흔들립니다.
   * [DING24] 라켓 종목 고찰에서도 지각-인지 수행(반응시간·정확도)이 먼저 떨어졌습니다.
   * 조건: 컨디션 2 이하 · 메모에 수면 부족/피곤/집중/타이밍/반응 같은 말 · 강도 8 이상인데 승률이나
   *   컨디션이 떨어진 날 중 하나. 화면에는 '약 7% 느려진다'만 쓰고 p 값은 stats에 둡니다. */
  var MENTAL = {
    lowCond: 2,                   /* 컨디션 2 이하 */
    lateCond: 4,                  /* 강도는 높은데 컨디션이 4 이하 */
    hardIntensity: 8,             /* 강도 8 이상 */
    lowRate: 50,                  /* 최근 승률 50% 미만 */
    respPct: 7,                   /* [CUTSEM19] 반응 약 7% 느려짐 */
    respP: 0.001,                 /* [CUTSEM19] p < 0.001 */
    /* 메모에서 '머리가 지친' 신호로 읽는 말 */
    words: ['수면', '잠이 부족', '잠을 못', '잠 부족', '잠이 짧', '피곤', '피로', '지쳤', '지침', '집중', '멍하', '타이밍', '반응', '머리가 무거', '생각이 많', '스트레스'],
    steps: [
      { name: '경기·훈련 30~60분 전 스마트폰 줄이기', how: '짧은 영상·메시지를 넘기는 것만으로 머리가 먼저 지칩니다. 코트 가기 전 30분은 화면을 내려놓고 몸만 풀어 두세요.' },
      { name: '세트 전 60초 눈·호흡 리셋', how: '눈을 감고 숨을 길게 내쉬면서 다음 2~3점에 쓸 코스 하나만 정합니다. 미리 정해 두면 반응이 느려져도 늦지 않아요.' },
      { name: '화려한 변칙보다 직선·가운데 기본 코스', how: '머리가 지친 날은 각도 노리기보다 가운데로 길게, 직선으로 먼저 밀어 두는 게 실수가 적습니다. 서브·리시브도 단순하게 가져가세요.' }
    ]
  };
  var MENTAL_STATS = {
    lowCond: MENTAL.lowCond, lateCond: MENTAL.lateCond, hardIntensity: MENTAL.hardIntensity,
    lowRate: MENTAL.lowRate, respPct: MENTAL.respPct, respP: MENTAL.respP
  };
  var MENTAL_SRC = 'Van Cutsem et al., Psychol Sport Exerc 45:101579, 2019 (DOI 10.1016/j.psychsport.2019.101579) · ' +
    'Ding et al., BMC Sports Sci Med Rehabil 16:179, 2024 (DOI 10.1186/s13102-024-00963-w)';
  var MENTAL_SRC_SHORT = '참고 논문 · Van Cutsem 2019 Psychol Sport Exerc (반응 약 7%↓) · Ding 2024 BMC SSMR';

  /* mentalFatigue(ctx)
   *   ctx: { cond, intensity, rate, note, weak }
   *   → { on, level:'cond'|'mind'|'hard', title, label, reason, brief, steps, mentalLine, source, sourceShort, stats }
   * 무작위 없음 — 같은 입력이면 항상 같은 결과(순수 함수). */
  function mentalFatigue(ctx) {
    ctx = ctx || {};
    var cond = ctx.cond == null ? null : Number(ctx.cond);
    var intensity = ctx.intensity == null ? null : Number(ctx.intensity);
    var rate = ctx.rate == null ? null : Number(ctx.rate);
    var text = String(ctx.note || '') + ' ' + (ctx.weak || []).join(' ');
    var word = '';
    for (var i = 0; i < MENTAL.words.length; i++) {
      if (MENTAL.words[i] && text.indexOf(MENTAL.words[i]) >= 0) { word = MENTAL.words[i]; break; }
    }
    var low = cond != null && cond <= MENTAL.lowCond;
    var hardDrop = intensity != null && intensity >= MENTAL.hardIntensity &&
      ((rate != null && rate < MENTAL.lowRate) || (cond != null && cond <= MENTAL.lateCond));
    var on = low || !!word || hardDrop;
    var level = low ? 'cond' : (word ? 'mind' : (hardDrop ? 'hard' : ''));

    var reason = '';
    if (low) {
      reason = '오늘 컨디션이 ' + cond + '까지 떨어졌어요. 이럴 땐 몸보다 머리가 먼저 지친 경우가 많아요. ' +
        '머리가 지치면 반응이 약 7% 느려지고, 같은 강도도 실제보다 더 힘들게 느껴져요.';
    } else if (word) {
      reason = '메모에 ' + word + ' 얘기가 있었어요. 몸이 멀쩡해도 머리가 지친 상태(정신적 피로)면 ' +
        '반응이 약 7% 느려지고 같은 강도도 실제보다 더 힘들게 느껴져요.';
    } else if (hardDrop) {
      reason = '오늘 강도 ' + intensity + '로 세게 쳤는데 ' +
        (rate != null ? '최근 승률 ' + rate + '%' : '컨디션 ' + cond) + '로 결과가 따라오지 않았어요. ' +
        '몸보다 머리가 먼저 지친 날은 반응이 약 7% 느려지고 같은 강도도 더 힘들게 느껴져요.';
    }

    return {
      on: on,
      level: level,
      title: '정신 피로 · 머리부터 지친 날',
      label: '반응 7%',
      cond: cond == null ? '' : cond,
      intensity: intensity == null ? '' : intensity,
      rate: rate == null ? '' : rate,
      word: word,
      reason: reason,
      /* 진단 목록에 들어가는 한 줄 */
      brief: on
        ? '몸보다 머리가 지친 날이에요. 반응이 약 7% 느려지고 같은 강도도 더 힘들게 느껴지니, 코트 30분 전 화면을 끄고 코스를 단순하게 가져가세요.'
        : '',
      steps: on ? MENTAL.steps.map(function (s) { return { name: s.name, how: s.how }; }) : [],
      /* 마음(맞춤처방)에 한 줄로 들어가는 문장 */
      mentalLine: '머리가 지친 날은 반응이 약 7% 느려져요 — 코트 30분 전 화면 끄고, 세트 전 60초 눈·호흡, 코스는 직선·가운데로 단순하게.',
      source: MENTAL_SRC,
      sourceShort: MENTAL_SRC_SHORT,
      stats: MENTAL_STATS
    };
  }

  /* ---------- 관절 보호 체크 — 어깨 과사용(GIRD) · 하지 피로 구간 ----------
   * 배드민턴 선수가 가장 자주 다치는 두 부위를 '측정 가능한 기준'으로 점검합니다.
   * [GUER23] 엘리트 19명(19.4±4.8세) 38주 추적, 42%가 우세측 주요 어깨 부상(SSI).
   *          사전검사 GIRD > 14°(OR 36.14), FR240 < 0.69(OR 28.0)이 독립 예측 인자.
   *          → 뒤쪽 관절낭(슬리퍼) 스트레치 + 외회전 원심성 보강.
   * [CEJ22] U-17 45명 12개월 추적, 47.4%가 어깨 통증 경험. 내회전 ROM 55° 이하 =
   *          1년 내 통증 확률 81%(민감도 75.0%, 특이도 83.3%).
   * [DU20] 대학 남자 15명. 피로가 쌓이면 고관절·무릎·발목의 시상면 초기접촉각·최대각·
   *          모멘트·파워·최대각 도달시간이 모두 줄고, 무릎이 특히 심함(p < 0.001).
   *          서론: 하지 부상이 전체의 43~86%, 부상은 경기·훈련 후반에 몰림.
   * [VAL18] 숙련 16명. 백핸드 네트 런지가 포핸드보다 무릎 내회전 속도·신전 모멘트가 커
   *          위험 요인이 많음(포핸드는 굴곡 각이 큼). 피로 후 시상면 각속도·모멘트 감소.
   * [FONG21] 측후방 스텝 중 앞발 착지(발목 33° 저측굴곡·18° 내회전)가 급성 외측 염좌의
   *          메커니즘. 예방은 앞발 착지 순간의 발목 제어·안정성.
   * 여기 숫자는 화면 문구와 테스트가 함께 씁니다. */
  var SHOULDER_RISK = {
    girdDeg: 14,            /* [GUER23] GIRD > 14° */
    girdOR: 36.14,
    fr240: 0.69,            /* [GUER23] FR240 < 0.69 */
    fr240OR: 28.0,
    irRomDeg: 55,           /* [CEJ22] 내회전 ROM ≤ 55° */
    irRomProbPct: 81,
    irRomSensPct: 75,
    irRomSpecPct: 83.3,
    eliteN: 19,
    followWeeks: 38,
    eliteInjuryPct: 42,
    youthN: 45,
    youthPainPct: 47.4
  };
  var LOWER_RISK = {
    lowerSharePct: [43, 86],   /* [DU20] 하지 부상 비중 */
    kneeMomentP: 0.001,        /* [DU20] 무릎 모멘트·파워 감소 유의수준 */
    plantarDeg: 33,            /* [FONG21] 착지 순간 저측굴곡 */
    irDeg: 18,                 /* [FONG21] 착지 순간 내회전 */
    toeTrials: 30,             /* [WEN25] 남자 아마추어 30명 · 발끝 방향 3조건 */
    toeOutDeg: 20,             /* [WEN25] toe-out(바깥 20°), toe-in도 같은 20° */
    toeInDeg: 20,
    toeOutSignificantP: [0.001, 0.025, 0.047, 0.038],  /* [WEN25] toe-out에서 유의하게 줄어든 값 */
    splitStepTrials: 18,       /* [WANG24] 대학 수준 남자 선수 18명 */
    splitStepP: 0.05,          /* [WANG24] 발목·무릎 돌림 차이 유의수준 */
    aclRecords: 435,           /* [XIAO26] 6개 DB 검색 결과 */
    aclStudies: 11,            /* [XIAO26] 전향적 생체역학 연구 11편 */
    achillesBwMin: 6,          /* [PHOM20] 전위 네트 런지 제동 시 아킬레스건 부하(체중 배수) */
    achillesBwMax: 12,
    patellarBw: 5,             /* [PHOM20] 전위 네트 런지 제동 시 슬개건 부하(체중 배수) */
    aclBackhandLandingPct: 48, /* [PHOM20] 백핸드 후위 오버헤드 후 반대발 한 발 착지 ACL 비중 */
    aclForehandCutPct: 38,     /* [PHOM20] 포핸드 사이드/백스텝 중 주력발 급정지 턴 ACL 비중 */
    heavyMinutes: 90,          /* 여기서부터 '피로 구간' 경고 */
    heavyIntensity: 8
  };
  var SHOULDER_SRC = 'Guermont et al., Phys Ther Sport 61:149-155, 2023 (DOI 10.1016/j.ptsp.2023.04.002) · ' +
    'Cejudo, IJERPH 19(20):13095, 2022 (DOI 10.3390/ijerph192013095)';
  var SHOULDER_SRC_SHORT = '참고 논문 · Guermont 2023 Phys Ther Sport · Cejudo 2022 IJERPH';
  var LOWER_SRC = 'Phomsoupha & Laffaye, Sci Sports 35(4), 2020 (DOI 10.1016/j.scispo.2020.01.002) · ' +
    'Du & Fan, Appl Sci 10(23):8703, 2020 (DOI 10.3390/app10238703) · ' +
    'Valldecabres et al., PeerJ 6:e6033, 2018 (DOI 10.7717/peerj.6033) · ' +
    'Fong et al., J Sport Health Sci 12(1):139-144, 2023 (DOI 10.1016/j.jshs.2021.03.007) · ' +
    'Wang et al., Bioengineering 11(5):501, 2024 (DOI 10.3390/bioengineering11050501) · ' +
    'Wen et al., BMC Sports Sci Med Rehabil 17(1):341, 2025 (DOI 10.1186/s13102-025-01393-y) · ' +
    'Xiao et al., Res Sports Med 34(6):737-760, 2026 (DOI 10.1080/15438627.2026.2680707)';
  var LOWER_SRC_SHORT = '참고 논문 · Du & Fan 2020 · Valldecabres 2018 · Fong 2021 · Wang 2024 · Wen 2025 · Xiao 2026 · Phomsoupha 2020';
  /* 팔꿈치·손목 과사용(라켓 엘보·손목 힘줄) — 내부 수치는 화면 문구와 테스트가 같이 씁니다 */
  var ARM_RISK = {
    tendinopathyPct: 28,      /* [SEN19] 25명 중 28%가 팔꿈치·손목·손 힘줄 통증 */
    elbowPct: 20, wristPct: 4,
    lateralSharePct: 45.9,    /* [SEN19] 그중 바깥쪽 팔꿈치가 가장 흔함 */
    noFlexPainPct: 100,       /* [SEN19] 상지 유연성 운동 안 하는 선수 전원 통증 */
    metaStudies: 6, metaN: 429, /* [YOON21] */
    eccentricSets: 3, eccentricReps: 15, eccentricWeeks: 4
  };
  var ARM_SRC = 'Senadheera et al., Am J Sports Sci Med 7(1):16-19, 2019 (DOI 10.12691/ajssm-7-1-3) · ' +
    'Yoon et al., J Clin Med 10(17):3968, 2021 (DOI 10.3390/jcm10173968) · ' +
    'Wen et al., Sports Health 3(6):500-503, 2011 (DOI 10.1177/1941738111409690) · ' +
    'Song et al., PNF and Movement, 2018';
  var ARM_SRC_SHORT = '참고 논문 · Senadheera 2019 · Yoon 2021 J Clin Med · Wen 2011 Sports Health';

  /* ---------- 어깨 브레이크 (bm-v1.115.0) ----------
   * [GUER23] Guermont, Mittelheisser, Reboursière, Gauthier & Drigny (2023),
   *   Phys Ther Sport, DOI 10.1016/j.ptsp.2023.04.002 — 엘리트 19명 38주 추적.
   *   주사용 어깨 부상의 두 예측 인자를 그대로 두 동작으로 옮겼습니다.
   *   ① 안으로 돌아가는 폭이 줄어든 어깨(뒤쪽이 굳은 어깨) → 옆으로 누워 뒤쪽 어깨 풀기
   *   ② 스매시 뒤 라켓을 멈춰 세우는 뒤쪽 힘이 약한 어깨 → 3초 천천히 버티는 '어깨 브레이크'
   * 두 논문 인자(GIRD > 14°, FR240 < 0.69)는 stats·참고 논문 줄에만 두고,
   * 화면 문구는 '안으로 도는 폭'·'브레이크 잡는 힘' 같은 코트 말로 씁니다.
   * 급수별 세트·도구(tiers)는 코칭 적용값이라 SHOULDER_RISK(논문 수치)와 분리합니다. */
  var SHOULDER_BRAKE = {
    title: '어깨 브레이크',
    stretchName: '옆으로 누워 뒤쪽 어깨 풀기',
    stretchSec: 30, stretchSets: 3,
    slowSec: 3, reps: 12, sets: 3, weekly: 3,
    grip: '밴드 장력은 마지막 한 번이 겨우 될 만큼 가볍게 — 힘이 아니라 3초를 세며 버티는 시간이 운동이에요.',
    why: '스매시를 친 뒤 라켓이 앞으로 넘어가지 않게 멈춰 세우는 힘은 등 뒤쪽, 어깨 뒤 근육이에요. ' +
      '뒤쪽 어깨가 굳으면 팔이 안으로 돌아가는 폭이 줄고, 그 힘이 약하면 머리 위로 치는 날 어깨가 찝히기 쉬워요. ' +
      '그래서 굳은 뒤쪽을 먼저 풀고(①), 3초에 걸쳐 천천히 버티는 브레이크 힘(②)을 같이 기릅니다.',
    tiers: {
      low: {
        label: '초심·D조', tool: '밴드', sets: '8회 × 2세트', howStart: '밴드를 단단히 고정하고',
        drillName: '밴드 어깨 브레이크 (3초 천천히 · 8회 × 2)',
        line: '초심·D조는 밴드 하나로 8회 × 2세트부터 — 자세가 흔들리면 세트를 늘리지 말고 3초 세는 것부터 익히세요.'
      },
      mid: {
        label: 'C조~A조', tool: '밴드', sets: '12회 × 3세트', howStart: '밴드를 단단히 고정하고',
        drillName: '밴드 어깨 브레이크 (3초 천천히 · 12회 × 3)',
        line: 'C조~A조는 12회 × 3세트, 주 3번 — 스매시를 많이 친 날은 코트가 끝난 뒤 한 세트만 더 하세요.'
      },
      high: {
        label: '선수부·자강', tool: '가벼운 아령(1~2kg)', sets: '12회 × 3세트', howStart: '가벼운 아령을 들고 서서,',
        drillName: '가벼운 아령 어깨 브레이크 (3초 천천히 · 12회 × 3)',
        line: '선수부·자강은 가벼운 아령으로 12회 × 3세트 — 세트 사이 60초 쉬고, 마지막 세트에서도 3초를 세는지 확인하세요.'
      }
    }
  };
  /* 급수 → 어깨 브레이크 단계 (low 초심·D조 / mid C조~A조 / high 선수부·자강) */
  function brakeTierOf(level) {
    var tier = GRADE_TIER[gradeOf(level)];
    if (tier == null || tier < 0) return 'mid';
    return tier <= 1 ? 'low' : (tier >= 5 ? 'high' : 'mid');
  }

  function guardShoulder(level) {
    var brakeTier = brakeTierOf(level);
    var brake = SHOULDER_BRAKE.tiers[brakeTier];
    return {
      label: '어깨',
      title: '어깨 보호 체크',
      /* 화면 제목은 쉬운 말로, 논문 수치는 내부 stats와 참고 출처 한 줄에만 남깁니다 */
      thresholdTitle: '쉬운 기준',
      checkTitle: '자가 체크',
      guideTitle: '오늘 할 것',
      /* 어깨 브레이크 — 원리 한 단락 + 내 급수에 맞춘 세트 안내 */
      brakeTitle: SHOULDER_BRAKE.title + ' — 스매시 뒤를 잡아 주는 힘',
      brakeWhy: SHOULDER_BRAKE.why,
      brakeTier: brakeTier,
      brakeTierLabel: brake.label,
      levelLine: brake.line,
      thresholds: [
        '주로 치는 어깨가 반대쪽보다 안으로 덜 돌아가면 어깨 부상 위험이 커져요',
        '라켓을 휘두른 뒤 브레이크 잡아 주는 뒤쪽 힘이 약해도 위험이 커져요',
        '누워서 팔을 벌렸을 때 주로 치는 쪽 손이 바닥 가까이 내려가지 않으면, 1년 안에 어깨 통증이 올 확률이 ' + SHOULDER_RISK.irRomProbPct + '%였어요'
      ],
      checks: [
        { name: '누워서 어깨 양쪽 비교하기', how: '똑바로 누워 팔을 90도로 벌리고 손바닥을 바닥 쪽으로 내려 보세요. 주로 치는 쪽 팔이 반대쪽보다 눈에 띄게 덜 내려가면 어깨 뒤쪽이 굳은 신호예요.' },
        { name: '어깨 뒤쪽 힘 균형', how: '라켓을 휘두른 뒤 브레이크 잡아주는 뒤쪽 근육이 약하면 통증이 생기기 쉬워요.' },
        { name: '체력 측정 때 코치에게 확인', how: '어깨 힘을 기계로 재는 측정이 있으면, 안으로 도는 각도와 뒤쪽 힘을 코치에게 같이 봐 달라고 하세요.' }
      ],
      guides: [
        { name: '옆으로 누워 뒤쪽 어깨 풀기 (30초 × 3)', how: '옆으로 누워 어깨를 90도로 들고, 반대 손으로 손목을 바닥 쪽으로 살짝 눌러 30초 멈추기 — 굳은 뒤쪽을 풀어 팔이 안으로 돌아가는 폭을 되찾는 동작이에요. 통증 3/10 이하로 하루 1~2번.' },
        { name: brake.drillName, how: brake.howStart + ' 팔꿈치를 몸에 붙인 채 3초에 걸쳐 바깥으로 돌렸다가 3초에 걸쳐 천천히 돌아오기 — ' + brake.sets + ', 주 ' + SHOULDER_BRAKE.weekly + '번. ' + SHOULDER_BRAKE.grip },
        { name: '벽에 등 대고 팔 위아래 밀기 (10회 × 2)', how: '벽에 등을 대고 팔을 벽에 붙여 위아래로 밀어 올리기 — 10회씩 2세트, 머리 위로 치기 전에 어깨 날개부터 고정해요.' }
      ],
      source: SHOULDER_SRC,
      sourceShort: SHOULDER_SRC_SHORT,
      stats: SHOULDER_RISK
    };
  }

  /* ---------- 오늘의 어깨 브레이크 — 어깨 부하가 큰 날의 코칭 (bm-v1.143.0) ----------
   * [GUER23] Guermont, Mittelheisser, Reboursière, Gauthier & Drigny (2023),
   *   Phys Ther Sport 61:149-155 (DOI 10.1016/j.ptsp.2023.04.002) — 엘리트 19명 38주 추적.
   *   같은 논문의 두 예측 인자를 '그날 할 일'로 옮깁니다.
   *   ① 뒤쪽 어깨가 굳어 팔이 안으로 돌아가는 폭이 줄어든 어깨(GIRD > 14°, OR 36.14)
   *   ② 스매시·클리어를 친 뒤 라켓을 멈춰 세우는 뒤쪽 힘이 약한 어깨(FR240 < 0.69, OR 28.0)
   *   → 코트 뒤 ①·②를 한 벌로: 옆으로 누워 뒤쪽 어깨 풀기 · 팔 가슴 앞으로 당기기 ·
   *     3초에 걸쳐 천천히 돌아오는 '어깨 브레이크'(브레이크 잡는 힘 보강).
   *   고강도 날엔 같은 논문의 관리 원칙(오버헤드 볼륨 줄이고 전위·풋워크로 전환)을 붙입니다.
   * 발동: 통증 '어깨' / 메모 '어깨·팔꿈치·결림·묵직' / 약점 '스매시·클리어'(머리 위 샷) /
   *       강도 8 이상이거나 90분 이상으로 어깨 부하가 큰 날.
   *       '드라이브'는 어깨 높이에서 팔을 뻗어 미는 동작이라, 강도 6 이상이거나 75분 이상인 날에만
   *       함께 봅니다 — 드라이브만 고른 가벼운 날까지 켜면 매일 뜨는 카드가 되기 때문입니다.
   * 화면 문구는 코트 말로, 논문 수치는 stats와 참고 논문 한 줄에만 둡니다. */
  var SHOULDER_LOAD = {
    hardIntensity: 8,      /* 강도 10점 중 8 이상이면 어깨 부하가 큰 날 */
    longMinutes: 90,       /* 90분 이상이면 긴 날 */
    driveIntensity: 6,     /* 드라이브만 고른 날은 강도 6 이상일 때 함께 봄 */
    driveMinutes: 75,      /* 또는 75분 이상 */
    minutes: 10,           /* 세 동작 합쳐 약 10분 */
    words: ['어깨', '팔꿈치', '결림', '묵직'],
    overhead: ['스매시', '클리어', '하이클리어', '오버헤드'],
    drive: ['드라이브']
  };
  var SHOULDER_LOAD_STATS = {
    hardIntensity: SHOULDER_LOAD.hardIntensity,
    longMinutes: SHOULDER_LOAD.longMinutes,
    driveIntensity: SHOULDER_LOAD.driveIntensity,
    driveMinutes: SHOULDER_LOAD.driveMinutes,
    minutes: SHOULDER_LOAD.minutes,
    girdDeg: SHOULDER_RISK.girdDeg, girdOR: SHOULDER_RISK.girdOR,
    fr240: SHOULDER_RISK.fr240, fr240OR: SHOULDER_RISK.fr240OR,
    irRomDeg: SHOULDER_RISK.irRomDeg, irRomProbPct: SHOULDER_RISK.irRomProbPct,
    eliteN: SHOULDER_RISK.eliteN, followWeeks: SHOULDER_RISK.followWeeks,
    eliteInjuryPct: SHOULDER_RISK.eliteInjuryPct
  };
  /* 약점 이름에 '머리 위 샷'이 들어 있는지 — 하이클리어·점프 스매시처럼 이름이 길어도 잡습니다 */
  function isOverheadSkill(name) {
    var s = String(name == null ? '' : name);
    for (var i = 0; i < SHOULDER_LOAD.overhead.length; i++) {
      if (SHOULDER_LOAD.overhead[i] && s.indexOf(SHOULDER_LOAD.overhead[i]) >= 0) return true;
    }
    return false;
  }

  /* shoulderBrakeGuide(painList, weakSkills, ctx)
   *   ctx: { intensity, minutes, note, load:{zone}, level }
   *   → { on, level:'pain'|'note'|'overhead'|'drive'|'load', title, label, minutes, tier, tierLabel,
   *       why[], reason, items[], advice, brief, stretchLine, rehabLine, note, source, sourceShort, stats }
   * 같은 입력이면 항상 같은 결과 (순수 함수) */
  function shoulderBrakeGuide(painList, weakSkills, ctx) {
    ctx = ctx || {};
    var pains = (painList || []).filter(Boolean);
    var weak = (weakSkills || []).filter(Boolean);
    var intensity = ctx.intensity == null ? null : Number(ctx.intensity);
    var minutes = ctx.minutes == null ? null : Number(ctx.minutes);
    var noteText = String(ctx.note || '');
    var zone = (ctx.load && ctx.load.zone) || '';

    var shoulderPain = pains.indexOf('어깨') >= 0;
    /* 오늘 직접 고른 어깨인지 — 최근 일지에서 가져온 통증이면 '오늘'이라고 쓰지 않습니다 (bm-v1.153.0) */
    var shoulderToday = shoulderPain && (ctx.todayPains == null || ctx.todayPains.indexOf('어깨') >= 0);
    var word = '';
    for (var i = 0; i < SHOULDER_LOAD.words.length; i++) {
      if (SHOULDER_LOAD.words[i] && noteText.indexOf(SHOULDER_LOAD.words[i]) >= 0) {
        word = SHOULDER_LOAD.words[i];
        break;
      }
    }
    var overheadSkill = '';
    for (var j = 0; j < weak.length; j++) {
      if (isOverheadSkill(weak[j])) { overheadSkill = String(weak[j]); break; }
    }
    var drive = weak.some(function (w) { return String(w).indexOf('드라이브') >= 0; });
    var hardDay = intensity != null && intensity >= SHOULDER_LOAD.hardIntensity;
    var longDay = minutes != null && minutes >= SHOULDER_LOAD.longMinutes;
    var heavyWeek = zone === 'spike' || zone === 'watch';
    var driveDay = drive && (
      (intensity != null && intensity >= SHOULDER_LOAD.driveIntensity) ||
      (minutes != null && minutes >= SHOULDER_LOAD.driveMinutes)
    );
    var on = shoulderPain || !!word || !!overheadSkill || driveDay || hardDay || longDay;
    var level = '';
    if (shoulderToday) level = 'pain';
    else if (shoulderPain) level = 'past';
    else if (word) level = 'note';
    else if (overheadSkill) level = 'overhead';
    else if (hardDay || longDay) level = 'load';
    else if (driveDay) level = 'drive';

    var tier = brakeTierOf(ctx.level);
    var brake = SHOULDER_BRAKE.tiers[tier];

    if (!on) {
      /* 꺼진 날은 화면에 아무 문장도 남기지 않습니다(기존 화면 그대로) */
      return {
        on: false, level: '', title: '', label: '', minutes: 0, tier: tier, tierLabel: brake.label,
        why: [], reason: '', items: [], advice: '', brief: '',
        stretchLine: '', rehabLine: '', note: '', source: '', sourceShort: '', stats: SHOULDER_LOAD_STATS
      };
    }

    var why = [];
    if (shoulderToday) why.push('어깨 통증');
    else if (shoulderPain) why.push('최근 일지 어깨 통증');
    if (word) why.push('메모 ‘' + word + '’');
    if (overheadSkill) why.push(overheadSkill + ' 약점');
    if (driveDay) why.push('드라이브');
    if (hardDay) why.push('강도 ' + intensity);
    if (longDay) why.push(minutes + '분');

    /* 왜 이 세 동작인지 — 코트 말로 한 단락 (논문 용어·수치는 여기 없음) */
    var base = '스매시·클리어를 친 뒤 라켓이 앞으로 넘어가지 않게 멈춰 세우는 힘은 어깨 뒤쪽 근육이에요. ' +
      '뒤쪽이 굳으면 팔이 안으로 돌아가는 폭이 줄고, 그 힘이 약하면 머리 위로 치는 날 어깨가 찝히기 쉬워요. ' +
      '그래서 굳은 뒤쪽을 먼저 풀고, 3초에 걸쳐 천천히 버티는 브레이크 힘을 같이 기릅니다.';

    var reason = '';
    if (level === 'pain') {
      reason = '오늘 어깨를 아픈 부위로 남겼어요. ' + base +
        ' 아래 세 동작은 코트를 마친 뒤에 하세요.';
    } else if (level === 'past') {
      /* 최근 일지에서 가져온 어깨 — 위 카드가 이미 날짜를 밝혔으므로 같은 문장을 되풀이하지 않습니다 */
      reason = '최근에 아팠던 어깨예요. ' + base +
        ' 오늘은 머리 위로 치는 양을 조금 줄이고, 코트를 마친 뒤 아래 세 동작으로 어깨를 먼저 풀어 주세요.';
    } else if (level === 'note') {
      reason = '오늘 메모에 ‘' + word + '’이라고 적었어요. ' + base +
        ' 묵직함이 남은 날은 이 세 동작을 먼저 하세요.';
    } else if (level === 'overhead') {
      reason = '오늘 ' + overheadSkill + '처럼 머리 위로 치는 샷을 약점으로 골랐어요. ' + base +
        ' 코트 전후로 아래 세 동작을 넣어 주세요.';
    } else if (level === 'drive') {
      reason = '오늘 드라이브를 약점으로 골랐는데, 드라이브는 어깨 높이에서 팔을 뻗어 미는 동작이 반복되는 샷이에요. ' + base +
        ' 드라이브 양을 줄이기보다 세트 사이에 어깨를 뒤로 모아 풀어 주세요.';
    } else {
      reason = '오늘은 ' + (longDay ? minutes + '분' : '강도 ' + intensity) + '으로 어깨에 부하가 큰 날이에요. ' + base +
        ' 코트를 마친 뒤 세 동작으로 마무리하세요.';
    }

    var advice = '';
    if (level === 'pain') {
      advice = '오늘은 스매시·클리어 개수를 절반으로. 통증이 3/10을 넘으면 그 세트에서 끝내고, 다음 날은 전위·풋워크 위주로 돌리세요.';
    } else if (level === 'past') {
      advice = '최근에 아팠던 어깨예요 — 오늘 머리 위로 치는 양을 30% 줄이고 전위·풋워크 위주로 돌리세요.';
    } else if (level === 'note') {
      advice = '묵직함이 남아 있으면 오늘 머리 위로 치는 양을 30% 줄이고 전위·풋워크 위주로 바꾸세요.';
    } else if (level === 'overhead') {
      advice = '코트 전 5분, 코트 후 5분 — 스매시를 많이 친 날은 브레이크 한 세트만 더 하세요.';
    } else if (level === 'drive') {
      advice = '드라이브는 어깨 높이에서 팔을 뻗어 미는 동작이에요. 세트 사이에 어깨를 뒤로 모아 3초 버티기로 풀어 주세요.';
    } else {
      advice = '긴·센 날은 마지막 30분에 어깨가 먼저 지쳐요 — 후반엔 스매시 개수를 줄이고 코스로 승부하세요.';
    }
    if (heavyWeek) advice += ' 이번 주 훈련량이 평소보다 많아 어깨 부하가 겹친 주예요.';

    var items = [
      {
        name: '옆으로 누워 뒤쪽 어깨 풀기 (30초 × 3)',
        how: '옆으로 누워 어깨를 90도로 들고 반대 손으로 손목을 바닥 쪽으로 살짝 눌러 30초 멈추기 — 굳은 뒤쪽을 풀어 팔이 안으로 돌아가는 폭을 되찾는 동작이에요. 통증 3/10 이하로 하루 1~2번.',
        min: 3
      },
      {
        name: '팔 가슴 앞으로 당기기 (30초 × 좌우 2)',
        how: '한쪽 팔을 가슴 앞으로 가로질러 반대 손으로 팔꿈치를 몸 쪽으로 당겨 30초 — 어깨 뒤쪽이 늘어나는 느낌이에요. 좌우 2번씩.',
        min: 2
      },
      {
        name: brake.drillName,
        how: brake.howStart + ' 팔꿈치를 몸에 붙인 채 3초에 걸쳐 바깥으로 돌렸다가 3초에 걸쳐 천천히 돌아오기 — ' +
          brake.sets + ', 주 ' + SHOULDER_BRAKE.weekly + '번. ' + SHOULDER_BRAKE.grip,
        min: 5
      }
    ];

    var brief = '';
    if (level === 'pain') {
      brief = '어깨 브레이크 — 오늘은 스매시·클리어를 절반으로 줄이고, 코트 뒤 뒤쪽 어깨 풀기 30초 × 3 + 3초에 걸쳐 천천히 돌아오는 브레이크(' + brake.sets + ')로 마무리하세요.';
    } else if (level === 'past') {
      brief = '어깨 브레이크 — 최근 일지에서 어깨를 아팠던 만큼, 머리 위 샷을 줄이고 코트 뒤 뒤쪽 어깨 풀기 30초 × 3 + 3초 천천히 브레이크(' + brake.sets + ')를 넣으세요.';
    } else if (level === 'note') {
      brief = '어깨 브레이크 — 「' + word + '」이 남은 날은 머리 위 샷을 줄이고, 코트 뒤 뒤쪽 어깨 풀기 30초 × 3 + 3초 천천히 브레이크(' + brake.sets + ')를 넣으세요.';
    } else if (level === 'overhead') {
      brief = '어깨 브레이크 — ' + overheadSkill + '를 친 날은 코트 전후로 뒤쪽 어깨 풀기 30초 × 3 + 3초 천천히 브레이크(' + brake.sets + ')를 넣으세요.';
    } else if (level === 'drive') {
      brief = '어깨 브레이크 — 드라이브가 많은 날은 세트 사이 어깨 뒤를 풀고, 3초 천천히 브레이크(' + brake.sets + ')로 마무리하세요.';
    } else {
      brief = '어깨 브레이크 — 길거나 센 날은 후반 스매시를 줄이고, 코트 뒤 뒤쪽 어깨 풀기 30초 × 3 + 3초 천천히 브레이크(' + brake.sets + ')를 하세요.';
    }

    return {
      on: true,
      level: level,
      title: SHOULDER_BRAKE.title,
      label: '세 동작 · 약 ' + SHOULDER_LOAD.minutes + '분',
      minutes: SHOULDER_LOAD.minutes,
      tier: tier,
      tierLabel: brake.label,
      why: why,
      reason: reason,
      items: items,
      advice: advice,
      brief: brief,
      /* 맞춤처방(스트레칭·회복)에 한 줄로 들어가는 문장 */
      stretchLine: '코트 뒤 어깨 브레이크 — 옆으로 누워 뒤쪽 어깨 풀기 30초 × 3 + 팔 가슴 앞으로 당기기 30초 × 좌우 2 + 3초에 걸쳐 천천히 돌아오는 브레이크 ' + brake.sets + '.',
      rehabLine: advice,
      note: '어깨가 찝히거나 팔이 안으로 덜 돌아가면 브레이크 힘이 약한 신호예요 — 세 동작을 6주 꾸준히 하면 어깨 뒤쪽 힘과 움직임이 같이 좋아집니다.',
      source: SHOULDER_SRC,
      sourceShort: SHOULDER_SRC_SHORT,
      stats: SHOULDER_LOAD_STATS
    };
  }

  /* ---------- 스매시가 뜨거나 네트에 걸릴 때 — 타점 → 다리 점프 힘 (bm-v1.144.0) ----------
   * 체전 1등 선수 현장 제보(2026-12-06 자정 AI 인터뷰):
   *   "'오늘따라 스매시가 자꾸 뜨거나 네트에 걸린다' 싶을 때 코트에서 제일 먼저 점검하는 것" = **타점 위치**,
   *   그다음 = **다리 점프 힘**.
   *   → ① 타점이 몸 뒤로 밀리면 공을 아래로 못 눌러 뜨고, 너무 낮거나 늦게 맞으면 각이 안 나와 네트에 걸림.
   *     ② 하체가 무거운 날은 점프 높이가 떨어져 타점 자체가 통째로 내려감(그래서 손목 힘은 마지막 문제).
   * 근거는 현장 기준 + 이미 앱이 쓰는 측정값 둘:
   *   [TOWLER23] 타점 = 신장의 1.44~1.59배(남 2.90m / 여 2.46m), 타점이 높을수록 공이 6° 더 아래로 꽂힘.
   *   [CHENG24] 피로 뒤 수직 점프 높이 3~4cm↓ → 같은 동작인데 타점이 내려갑니다.
   * 화면 문구는 코트 말투, 논문 수치는 stats·참고 한 줄에만. 실존 선수 이름은 쓰지 않습니다. */
  var SMASH_POINT = {
    title: '스매시 타점·점프 힘',
    label: '점검 2단계 · 드릴 약 10분',
    minutes: 10,
    /* 약점 목록에서 잡는 말 — '점프 스매시'도 '스매시'로 걸립니다 */
    weakWords: ['스매시', '후위', '타점'],
    /* 메모 주제어 — 이 말이 있을 때만 카드가 켜집니다 */
    noteWords: ['스매시', '타점', '점프'],
    /* 메모 증상어 — '네트'와 함께 있을 때만(네트에 걸린다) 켜집니다 */
    noteSymptoms: ['뜬', '뜨는', '떴', '걸리', '걸려', '걸렸'],
    lowerPain: ['무릎', '허벅지', '발목'],
    hardIntensity: 8,
    longMinutes: 90,
    contactRatio: [1.44, 1.59],   /* [TOWLER23] 타점 높이 ÷ 신장 */
    jumpHeightCm: 53.6,           /* [TOWLER23] 국제대회 남자 평균 점프 높이 */
    steeperDeg: 6,                /* [TOWLER23] 타점이 높을수록 셔틀이 더 아래로 꽂히는 각도 차 */
    jumpDropCm: [3, 4]            /* [CHENG24] 피로 뒤 점프 높이 감소 */
  };
  var SMASH_POINT_STATS = {
    contactRatioMin: SMASH_POINT.contactRatio[0],
    contactRatioMax: SMASH_POINT.contactRatio[1],
    jumpHeightCm: SMASH_POINT.jumpHeightCm,
    steeperDeg: SMASH_POINT.steeperDeg,
    jumpDropCm: SMASH_POINT.jumpDropCm[0],
    jumpDropCmMax: SMASH_POINT.jumpDropCm[1],
    hardIntensity: SMASH_POINT.hardIntensity,
    longMinutes: SMASH_POINT.longMinutes,
    minutes: SMASH_POINT.minutes
  };
  var SMASH_POINT_SRC = 'Towler & King, Int J Racket Sports Sci 5(1):47-56, 2023 (DOI 10.30827/ijrss.33248) · ' +
    'Cheng et al., Sports Health 17(1):126-134, 2024 (DOI 10.1177/19417381241245908) · ' +
    '체전 1등 선수 현장 기준(2026-12-06)';
  var SMASH_POINT_SRC_SHORT = '현장 기준 · 타점은 키의 1.44~1.59배 · 피로하면 점프 3~4cm↓ (Towler 2023 · Cheng 2024)';

  /* 타점 되찾기 드릴 3개 — 급수와 상관없이 '타점 → 점프' 순서를 그대로 익힙니다 */
  function smashDrills() {
    return [
      {
        name: '타점 잡기', sets: '10개 × 2',
        how: '파트너가 높게 올려 준 공을 제자리에서 칩니다. 공이 오기 전에 라켓을 어깨 위로 먼저 올려 두고, 공이 머리 앞 위에 왔을 때 팔을 쭉 펴서 맞히세요 — 뜨면 타점이 뒤, 네트에 걸리면 타점이 낮은 신호예요.'
      },
      {
        name: '점프 최고점 스매시', sets: '8개 × 2',
        how: '가볍게 두 발로 뛰어 최고점에서 공을 맞히고, 내려오면서 치지 않습니다. 착지 후 1초 버티기까지 한 동작으로 — 8개 중 점프가 눈에 띄게 낮아지는 공이 나오면 한 세트 쉬세요.'
      },
      {
        name: '무릎 앉히기 리듬', sets: '10회',
        how: '공 없이, 무릎을 한 번 앉히며 양팔을 뒤로 보냈다가 올라오면서 라켓을 머리 위로 올립니다. 3초에 한 번씩 10회 — 올라오는 힘이 타점 높이를 만든다는 감각부터 익히세요.'
      }
    ];
  }

  /* 받침에 따라 '을/를'을 골라 '타점를' 같은 어색한 표기를 없앱니다 */
  function withJosa(word, withBatchim, without) {
    var s = String(word || '');
    var code = s.charCodeAt(s.length - 1);
    var has = code >= 0xac00 && code <= 0xd7a3 ? (code - 0xac00) % 28 !== 0 : false;
    return s + (has ? withBatchim : without);
  }

  /* smashPointGuide(painList, weakSkills, ctx)
   *   ctx: { intensity, minutes, note, level }
   *   → { on, level:'note'|'weak', title, label, minutes, why[], reason, items[], advice, drills[],
   *       brief, drillLine, note, tired, source, sourceShort, stats }
   * 같은 입력이면 항상 같은 결과 (순수 함수) */
  function smashPointGuide(painList, weakSkills, ctx) {
    ctx = ctx || {};
    var pains = (painList || []).filter(Boolean);
    var weak = (weakSkills || []).filter(Boolean);
    var noteText = String(ctx.note || '');
    var intensity = ctx.intensity == null ? null : Number(ctx.intensity);
    var minutes = ctx.minutes == null ? null : Number(ctx.minutes);

    function firstWord(text, list) {
      for (var i = 0; i < list.length; i++) {
        if (list[i] && text.indexOf(list[i]) >= 0) return list[i];
      }
      return '';
    }
    /* 메모: '스매시·타점·점프'가 있거나, '네트' + '뜨/걸리'가 함께 있을 때만 */
    var topic = firstWord(noteText, SMASH_POINT.noteWords);
    var symptom = firstWord(noteText, SMASH_POINT.noteSymptoms);
    var netWord = noteText.indexOf('네트') >= 0;
    var noteWord = topic || ((netWord && symptom) ? '네트' : '');
    /* 약점: 스매시(점프 스매시 포함)·후위·타점 */
    var smashSkill = '';
    for (var j = 0; j < weak.length && !smashSkill; j++) {
      var w = String(weak[j]);
      for (var k = 0; k < SMASH_POINT.weakWords.length; k++) {
        if (w.indexOf(SMASH_POINT.weakWords[k]) >= 0) { smashSkill = w; break; }
      }
    }
    var lower = pains.filter(function (p) { return SMASH_POINT.lowerPain.indexOf(p) >= 0; });
    var hardDay = intensity != null && intensity >= SMASH_POINT.hardIntensity;
    var longDay = minutes != null && minutes >= SMASH_POINT.longMinutes;
    var tired = lower.length > 0 || hardDay || longDay;
    var on = !!noteWord || !!smashSkill;
    var level = noteWord ? 'note' : (smashSkill ? 'weak' : '');

    if (!on) {
      /* 꺼진 날은 화면에 아무 문장도 남기지 않습니다(기존 화면 그대로) */
      return {
        on: false, level: '', title: '', label: '', minutes: 0, tired: false,
        why: [], reason: '', items: [], advice: '', drills: [],
        brief: '', short: '', drillLine: '', note: '', source: '', sourceShort: '', stats: SMASH_POINT_STATS
      };
    }

    var why = [];
    if (noteWord) why.push('메모 ‘' + noteWord + '’');
    if (smashSkill) why.push(smashSkill + ' 약점');
    if (lower.length) why.push(lower.join('·') + ' 통증');
    if (hardDay) why.push('강도 ' + intensity);
    if (longDay) why.push(minutes + '분');

    /* 왜 이 순서인지 — 코트 말로 두 문장 (논문 용어·수치는 여기 없음) */
    var contactWhy = '먼저 ① 타점 위치 — 공이 몸 뒤로 밀려 맞으면 공을 아래로 누르지 못해 뜨고, 팔을 덜 펴고 낮게·늦게 맞으면 각이 안 나와 네트에 걸려요.';
    var jumpWhy = '그다음 ② 다리 점프 힘 — 하체가 무거운 날은 점프가 낮아져서 같은 동작인데도 타점이 통째로 내려갑니다.';
    var tiredWhy = '';
    if (tired) {
      tiredWhy = lower.length
        ? ' 오늘 ' + lower[0] + ' 쪽이 무겁다고 남겼으니 ②부터 확인하세요.'
        : ' 오늘 ' + (hardDay ? '강도 ' + intensity : minutes + '분') + '으로 다리가 지친 날이라 ②부터 확인하세요.';
    }

    var reason = level === 'note'
      ? '오늘 메모에 ‘' + noteWord + '’라고 적었어요. 이럴 때 손목 힘부터 의심하면 점점 더 세게 치다가 자세만 무너집니다. ' + contactWhy + ' ' + jumpWhy + tiredWhy
      : '오늘 ' + withJosa(smashSkill, '을', '를') + ' 약점으로 골랐어요. 세게 치는 것보다 자리를 되찾는 게 먼저예요. ' + contactWhy + ' ' + jumpWhy + tiredWhy;

    var items = [
      {
        name: '① 타점 위치 (공을 머리 앞·위에서 맞았나)',
        how: '내려치는 자리가 몸 뒤로 밀렸으면 공을 아래로 못 눌러 뜨고, 팔을 덜 펴고 낮게·늦게 맞으면 각이 안 나와 네트에 걸려요. 라켓을 어깨 위로 먼저 올려 두고 공이 머리 앞 위에 왔을 때 팔을 쭉 펴서 맞히세요. 뜨면 타점이 뒤, 걸리면 타점이 낮은 신호예요.'
      },
      {
        name: '② 다리 점프 힘 (뜨는 높이가 평소와 같은가)',
        how: '준비할 때 무릎을 한 번 앉혔다가 올라오면서 치고, 점프는 최고점에서 공을 맞히세요. 내려오면서 치면 이미 타점이 떨어져 있어요. 마지막 세트에 점프가 낮아지거나 착지 소리가 커지면 다리 힘이 빠진 신호 — 그때는 점프를 줄이고 제자리 스매시로 타점만 다시 잡으세요.'
      }
    ];

    var advice = level === 'note'
      ? '오늘은 손목 힘을 더 주지 말고, 공이 오기 전에 라켓을 먼저 올려 두는 것 하나만 바꿔 보세요. 3개마다 떴는지·걸렸는지 세어 보면 원인이 바로 보여요.'
      : '스매시를 세게 치기보다 타점 높이부터 잡으세요. 타점이 잡히면 같은 힘으로도 공이 앞·아래로 꽂혀요.';
    if (tired) advice += ' 오늘은 점프 스매시 개수를 절반으로 줄이고 제자리 스매시로 확인하세요.';

    var brief = level === 'note'
      ? '스매시 타점·점프 힘 — ‘' + noteWord + '’ 신호는 ① 타점이 뒤로 밀렸는지(뜸), 낮거나 늦는지(네트에 걸림) → ② 다리 점프 힘 순서로 보세요.'
      : '스매시 타점·점프 힘 — 세게 치기 전에 ① 타점 위치(머리 앞·위) → ② 다리 점프 힘(최고점에서 치기) 순서로 점검하세요.';
    if (tired && level !== 'note') brief += ' 오늘은 점프 스매시는 절반으로.';
    /* 2026-12-06 06시 점검 — 진단 목록에는 1~2줄 핵심만. 예전에는 위 brief(증상 설명 두 갈래)가
     * 목록에 그대로 들어가 바로 아래 상세 카드·추천 드릴 1번과 같은 말이 겹쳤습니다.
     * 목록은 짧게, 상세는 '자세히 보기' 안 한 접기로 내려 두었습니다(js/views/log.js). */
    var short = level === 'note'
      ? '뜨면 타점이 뒤, 걸리면 타점이 낮은 신호예요 — ① 타점 위치 → ② 다리 점프 힘 순서로 보세요.'
      : '세게 치기 전에 ① 타점 위치 → ② 다리 점프 힘 순서로 보세요.';
    if (tired) short += ' 오늘은 ②부터.';

    return {
      on: true,
      level: level,
      title: SMASH_POINT.title,
      label: SMASH_POINT.label,
      minutes: SMASH_POINT.minutes,
      tired: tired,
      why: why,
      reason: reason,
      items: items,
      advice: advice,
      drills: smashDrills(),
      brief: brief,
      short: short,
      /* 맞춤처방(회복)에 한 줄로 들어가는 문장 */
      drillLine: '스매시 타점 점검 — 타점 잡기 10개 × 2 + 점프 최고점 스매시 8개 × 2. 뜨면 타점이 뒤, 네트에 걸리면 타점이 낮은 신호예요.',
      note: '타점이 높을수록 공이 더 아래로 꽂혀요 — 국제대회 선수 타점은 키의 1.4~1.6배였고, 피로하면 점프가 3~4cm 낮아져 타점도 같이 내려갑니다.',
      source: SMASH_POINT_SRC,
      sourceShort: SMASH_POINT_SRC_SHORT,
      stats: SMASH_POINT_STATS
    };
  }

  /* ---------- 무릎·발목 브레이크 (bm-v1.134.0) ----------
   * [PHOM20] Phomsoupha & Laffaye (2020), Sci Sports 35(4), DOI 10.1016/j.scispo.2020.01.002
   *   - 전위 네트 런지 제동 시 아킬레스건 체중 6~12배 · 슬개건 체중 5배 부하
   *   - ACL 비접촉 부상 메커니즘: 백핸드 후위 오버헤드 후 반대발 한 발 착지(48%),
   *     포핸드 사이드/백스텝 중 주력발 급정지 턴(38%)
   * [XIAO26] Xiao et al. (2026) — 착지 시 knee valgus 방지 + 햄스트링·코어 안정성 */
  var KNEE_BRAKE = {
    title: '무릎·발목 브레이크',
    holdSec: 3,
    weekly: 3,
    why: '전위 네트로 길게 뻗어 멈출 때 무릎 앞 힘줄에는 체중의 ' + LOWER_RISK.patellarBw +
      '배, 아킬레스건에는 최대 ' + LOWER_RISK.achillesBwMax + '배 가까운 충격이 한 번에 걸려요. ' +
      '특히 백핸드 뒤로 물러나 점프한 뒤 반대쪽 한 발로 내려앉을 때(' + LOWER_RISK.aclBackhandLandingPct +
      '%)나 포핸드 옆 스텝에서 급하게 멈춰 설 때(' + LOWER_RISK.aclForehandCutPct +
      '%) 무릎이 안쪽으로 꺾이기 쉬워요. 햄스트링(허벅지 뒤)과 코어로 브레이크를 걸어 주는 연습을 급수에 맞춰 함께 챙깁니다.',
    tiers: {
      low: {
        label: '초심·D조', tool: '맨몸', sets: '8회 × 2세트',
        drillName: '스플릿 → 두 발 착지 멈춤 (3초 버티기 · 8회 × 2)',
        how: '제자리에서 가볍게 스플릿 스텝 후 두 발로 동시에 부드럽게 착지해 3초 멈추기 — 8회 × 2세트, 주 3번. 무릎이 발끝보다 안쪽으로 모이지 않는지 거울로 먼저 확인하세요.',
        line: '초심·D조는 두 발 착지 3초 멈춤 8회 × 2세트부터 — 무릎이 안쪽으로 모이지 않게 발끝 방향과 나란히 세우는 감각부터 익히세요.'
      },
      mid: {
        label: 'C조~A조', tool: '맨몸·코어', sets: '10회 × 3세트',
        drillName: '반대발 한 발 착지 + 플랭크 30초 (3초 버티기 · 10회 × 3)',
        how: '백핸드 뒤쪽 스윙 동작 후 라켓 반대쪽 한 발로 소리를 죽여 착지해 3초 멈추기 10회 + 플랭크 30초 — 3세트, 주 3번. 몸통이 흔들리지 않아야 무릎이 버텨요.',
        line: 'C조~A조는 한 발 착지 3초 버티기 10회 + 플랭크 30초를 3세트로 — 지친 마지막 세트일수록 코어가 먼저 버텨 줘야 무릎이 안 꺾여요.'
      },
      high: {
        label: '선수부·자강', tool: '코트 착지·햄스트링', sets: '12회 × 3세트',
        drillName: '후위 점프 한 발 착지 + 한 발 햄스트링 브릿지 (12회 × 3)',
        how: '백핸드 후위 점프 후 반대발 한 발 착지 3초 정지 12회 + 누워서 한 발 햄스트링 브릿지 12회 — 3세트, 주 3번. 착지 순간 발바닥 전체로 소리를 죽여 내려앉으세요.',
        line: '선수부·자강은 후위 점프 한 발 착지 3초 정지 12회 × 3세트 + 한 발 햄스트링 브릿지 — 햄스트링과 코어가 같이 잡아야 후반 3세트 착지가 무너지지 않습니다.'
      }
    }
  };

  function guardLower(level) {
    var brakeTier = brakeTierOf(level);
    var kb = KNEE_BRAKE.tiers[brakeTier];
    return {
      label: '무릎·발목',
      title: '무릎·발목 보호 체크',
      thresholdTitle: '쉬운 기준',
      checkTitle: '조심할 동작',
      guideTitle: '오늘 할 것',
      brakeTitle: KNEE_BRAKE.title + ' — 런지·착지 충격을 잡아 주는 힘',
      brakeWhy: KNEE_BRAKE.why,
      brakeTier: brakeTier,
      brakeTierLabel: kb.label,
      levelLine: kb.line,
      thresholds: [
        '배드민턴에서 가장 많이 다치는 곳이 다리이고, 부상은 대부분 경기·훈련 끝날 때 몰려요',
        '피곤해지면 무릎을 굽히는 힘과 착지에서 버티는 힘이 먼저 떨어져요',
        '포핸드보다 백핸드 쪽으로 길게 뻗는 런지가 무릎에 더 위험해요',
        '대각선 뒤로 빠지면서 발끝부터 먼저 닿으면 발목이 접질리기 쉬워요',
        '런지로 앞으로 딛을 때 발끝을 몸 안쪽으로 말아 딛으면(안쪽으로 말기 · toe-in) 뒤꿈치에 힘이 몰리고 발목이 바깥으로 꺾이는 부담이 커져요',
        '같은 런지라도 발끝을 몸이 가는 방향이나 조금 바깥으로 열어 딛으면(바깥으로 열기 · toe-out) 발목이 바깥으로 꺾이는 힘과 뒤꿈치 충격이 줄어요',
        '점프 스매시에서 내려올 때 두 무릎이 안쪽으로 모이면 무릎 안쪽 인대에 부담이 커져요 — 무릎은 발끝과 같은 방향으로 두고 부드럽게 내려앉아야 해요',
        '급하게 방향을 바꾸다 발목을 접질리는 경우가 가장 많아요 — 방향을 바꾸기 직전에 가볍게 한 번 뛰어 두 발을 살짝 떼는 스플릿 스텝을 넣으면 백핸드 쪽으로 길게 뻗을 때 발목이 비틀리는 부담이 줄어요'
      ],
      checks: [
        { name: '백핸드 앞쪽 런지 조심', how: '포핸드보다 백핸드 쪽으로 길게 뻗을 때 무릎에 비틀리는 힘이 더 실려요. 지친 마지막 세트엔 무리해서 깊게 뻗지 마세요.' },
        { name: '대각선 뒤로 빠질 때 발바닥 전체로 착지', how: '뒤·옆으로 물러나면서 발끝부터 먼저 닿으면 발목을 삐기 쉬워요.' },
        { name: '마지막 세트 런지 5개로 확인', how: '지친 마지막 세트에 백핸드 런지 5개를 해 보고 무릎이 안으로 무너지거나 발이 미끄러지면 오늘은 더 뛰지 마세요.' },
        { name: '런지 착지 발끝 방향', how: '앞으로 런지할 때 딛는 발끝이 몸 안쪽으로 말려 있으면(toe-in) 뒤꿈치에 힘이 몰려요. 발끝을 몸이 가는 방향에서 조금 바깥으로 ' + LOWER_RISK.toeOutDeg + '도 정도 열어(toe-out) 딛으면 발목이 바깥으로 꺾이는 힘과 뒤꿈치 충격이 줄어요.' },
        { name: '점프 착지 무릎 정렬', how: '점프 스매시에서 내려올 때 무릎이 안쪽으로 모이면(무릎이 X자로 무너지면) 무릎 인대에 부담이 커져요. 착지 전에 무릎을 발끝 방향으로 벌리고 엉덩이를 살짝 뒤로 빼며 두 발로 부드럽게 내려앉으세요.' },
        { name: '방향 바꾸기 전 스플릿 스텝 한 번', how: '급하게 돌아서거나 착지할 때 발목이 안쪽으로 꺾이면 접질리기 쉬워요. 방향을 바꾸기 직전에 가볍게 한 번 뛰어 두 발을 살짝 떼는 스플릿 스텝으로 멈춘 뒤 발바닥 전체로 디디세요. 같은 선수 18명을 비교한 연구에서 이렇게 스플릿 스텝을 넣으면 백핸드 쪽으로 길게 뻗을 때 발목이 덜 비틀렸어요.' }
      ],
      guides: [
        { name: '허벅지 앞 힘 기르기 (계단 오르기 → 런지 → 한 발 내리기)', how: '20cm 계단 오르내리기 12회 → 앞으로 런지 10회 → 한 발로 천천히 내려오기 8회, 주 2~3번(무릎이 아프면 앞 단계만).' },
        { name: '엉덩이 힘 기르기 (엉덩이 들기 · 옆으로 걷기)', how: '누워서 엉덩이 들어올리기 15회 × 3 + 밴드 걸고 옆으로 걷기 10걸음 × 2 — 피곤할 때 제일 먼저 풀리는 힘이에요.' },
        { name: '발목 버티기 · ' + kb.drillName, how: '한 발로 30초 서기 2번 + ' + kb.how }
      ],
      source: LOWER_SRC,
      sourceShort: LOWER_SRC_SHORT,
      stats: LOWER_RISK
    };
  }

  /* 팔꿈치·손목 보호 체크 — 라켓을 계속 쥐고 손목으로 마무리하는 동작의 과사용
   * 화면은 쉬운 말(동호인 열 명 중 셋, 팔꿈치 바깥쪽, 그립 힘)로만 쓰고
   * 정확한 출처·수치는 stats와 참고 논문 한 줄에 담습니다. */
  function guardArm() {
    return {
      label: '팔꿈치·손목',
      title: '팔꿈치·손목 보호 체크',
      thresholdTitle: '쉬운 기준',
      checkTitle: '자가 체크',
      guideTitle: '오늘 할 것',
      thresholds: [
        '배드민턴은 라켓을 계속 쥐고 손목으로 마무리해서, 동호인 열 명 중 셋꼴로 팔꿈치·손목 힘줄 통증을 겪어요',
        '그중 제일 흔한 게 바깥쪽 팔꿈치(라켓 엘보)예요 — 팔을 뻗어 손등을 위로 든 채 손목을 누를 때 아프면 이쪽이에요',
        '운동 전후 팔·손목 스트레칭을 하지 않는 선수는 조사에서 전원이 통증을 겪었어요',
        '손목 새끼손가락 쪽이 아프면 그립을 꽉 쥐는 습관과 손목만 튕기려는 동작을 먼저 의심하세요'
      ],
      checks: [
        { name: '손등을 위로 두고 손목 눌러 보기', how: '팔을 앞으로 뻗고 손등이 위를 보게 한 뒤 반대 손으로 손목을 아래로 살짝 눌러 3초 — 팔꿈치 바깥이 찌르듯 아프면 라켓 엘보 신호예요.' },
        { name: '컵이나 라켓 들 때 아픈지', how: '가벼운 컵을 들 때도 팔꿈치 바깥이 아프면 근력보다 그립을 꽉 쥐는 습관부터 고치세요.' },
        { name: '손목 돌릴 때 힘이 빠지는지', how: '손목을 새끼손가락 쪽으로 돌릴 때 아프거나 힘이 빠지면 그립 두께와 손목 스냅 양을 먼저 줄이세요.' }
      ],
      guides: [
        { name: '손목 천천히 내리기 (15회 × 3세트, 주 3번)', how: '가벼운 물병을 들고 손목을 위로 든 뒤 4~5초에 걸쳐 천천히 내리기 — 아프지 않은 무게로 15회씩 3세트, 4주 이상 꾸고히. 통증이 6/10을 넘으면 무게를 낮추세요.' },
        { name: '팔뚝·손목 스트레칭 (20~30초 × 3번)', how: '손바닥을 벽에 대고 팔을 편 채 몸을 살짝 돌려 20~30초, 이어 손등을 벽에 대고 같은 방법으로 — 코트 오기 전과 마친 뒤 매일.' },
        { name: '그립은 10에 3 힘으로', how: '라켓을 쥜 때 손가락 힘을 10에 3 정도로 두고 치는 순간에만 살짝 조이기 — 힘을 빼면 팔꿈치·손목에 가는 부담이 줄어요.' },
        { name: '손목 대신 팔뚝 돌리기(회내)', how: '스매시는 팔꿈치를 축으로 팔뚝을 안쪽으로 돌려 라켓 면을 닫는 동작이에요. 손목만 튕기는 습관이 팔꿈치 힘줄을 먼저 지치게 하니, 팔꿈치를 펴서 던지듯 치지 말고 팔뚝 회전으로 마무리하세요.' }
      ],
      source: ARM_SRC,
      sourceShort: ARM_SRC_SHORT,
      stats: ARM_RISK
    };
  }

  /* ---------- 발목 재발 방지 — 균형 3단계 + 발목 바깥 힘 (bm-v1.151.0) ----------
   * 배드민턴에서 가장 흔한 급성 부상이 발목 염좌(접질림)이고, 한 번 접질린 쪽은 또 접질립니다.
   * 워밍업과 쿨다운은 '그날의 준비·정리'라면, 이 카드는 접질린 뒤·불편한 날에 집에서 하는
   * 4주 프로그램입니다(주 3번 · 5분).
   * [VRIEND16] Vriend I., Gouttebarge V., van Mechelen W., Verhagen E.A.L.M.,
   *   <Neuromuscular training is effective to prevent ankle sprains in a sporting population:
   *   a meta-analysis translating evidence into optimal prevention strategies>,
   *   JISAKOS 1:202-213, 2016 (DOI: 10.1136/jisakos-2016-000062) — 30편(24 RCT).
   *   균형 훈련을 포함한 신경근 훈련이 발목 염좌 위험을 유의하게 줄였습니다(RR 0.60, 95%CI 0.51~0.71).
   *   이전에 접질린 선수만 모은 분석에서도 RR 0.69 (95%CI 0.49~0.98) → 약 31% 감소.
   *   14편은 균형 훈련 하나만으로도 효과가 있었고, 기구(밸런스 보드) 없이도 같은 효과였습니다.
   *   → 기구 없이 '한 발 서기 → 눈 감고 → 옆으로 뻗기'만으로 만든 프로그램.
   * [FONG21] Fong et al., J Sport Health Sci 12(1):139-144, 2023 (DOI: 10.1016/j.jshs.2021.03.007) —
   *   측후방 스텝에서 앞발 착지(발목 33° 저측굴곡 · 18° 내회전)가 급성 외측 염좌의 메커니즘.
   * 화면에는 '다시 접질릴 위험을 30%가량 줄였다'만 쓰고 RR 값은 stats 에 둡니다. */
  var ANKLE = {
    title: '발목 다시 접질리지 않게',
    weeks: 4,
    perWeek: 3,
    painSafeMax: 3,           /* 통증 3/10 이하일 때만 연습 */
    words: ['접질', '삐끗', '삐었', '삐는', '발목'],
    steps: [
      {
        name: '한 발 서기 30초 × 3 (좌우)',
        how: '한 발로 서서 30초 버티기, 좌우 3번입니다. 발바닥 전체로 디디고 무릎은 살짝 굽힌 채, 흔들리면 손을 짚어도 됩니다.'
      },
      {
        name: '눈 감고 한 발 서기 15초 × 3',
        how: '1단계가 30초 동안 안 흔들리면 눈을 감고 15초입니다. 무서우면 벽 옆에서 하세요. 눈을 감으면 발목이 스스로 균형을 잡는 연습이 됩니다.'
      },
      {
        name: '한 발로 옆으로 뻗었다 돌아오기 10회',
        how: '한 발로 서서 반대발을 옆·뒤로 살짝 뻗었다가 발바닥 전체로 돌아옵니다. 코트에서 방향을 바꾸는 동작과 가장 비슷해요.'
      },
      {
        name: '밴드로 발목 바깥으로 버티기 12회 × 2',
        how: '의자 다리에 밴드를 걸고 발끝을 몸 바깥으로 천천히 밀었다 돌아옵니다. 접질림을 막는 발목 바깥 근육을 채워요.'
      }
    ]
  };
  var ANKLE_STATS = {
    nmtRR: 0.60, nmtCI: '0.51~0.71',
    prevSprainRR: 0.69, prevSprainCI: '0.49~0.98',
    studies: 30, rcts: 24, balanceOnlyStudies: 14,
    plantDeg: 33, irDeg: 18,
    weeks: ANKLE.weeks, perWeek: ANKLE.perWeek
  };
  var ANKLE_SRC = 'Vriend et al., JISAKOS 1:202-213, 2016 (DOI: 10.1136/jisakos-2016-000062) — ' +
    '균형 훈련 포함 신경근 훈련이 발목 염좌 위험 RR 0.60 (95%CI 0.51~0.71), 이전에 접질린 선수에서 RR 0.69 (95%CI 0.49~0.98) · ' +
    'Fong et al., J Sport Health Sci 12(1):139-144, 2023 (DOI: 10.1016/j.jshs.2021.03.007) — 앞발 착지가 급성 외측 염좌의 메커니즘';
  var ANKLE_SRC_SHORT = '참고 논문 · Vriend 2016 JISAKOS (균형 훈련, 재발 위험 31%↓) · Fong 2021 J Sport Health Sci';

  /* ankleGuide(pains, ctx) → { on, level, title, label, steps, reason, brief, note, source, sourceShort, stats }
   *   pains: 오늘 통증 + 최근 30일에 3회 이상 나온 부위
   *   ctx: { note, level }
   * 발목·발 통증이 있거나 메모에 '접질·삐끗' 같은 말이 있을 때만 켜집니다. */
  function ankleGuide(pains, ctx) {
    ctx = ctx || {};
    var list = pains || [];
    var note = String(ctx.note || '');
    var pain = list.indexOf('발목') >= 0 || list.indexOf('발') >= 0;
    /* 오늘 직접 고른 발목인지 — 최근 일지에서 가져온 통증이면 '오늘'로 적지 않습니다 (bm-v1.153.0) */
    var painToday = pain && (ctx.todayPains == null || ctx.todayPains.indexOf('발목') >= 0 || ctx.todayPains.indexOf('발') >= 0);
    var word = '';
    if (!pain) {
      for (var i = 0; i < ANKLE.words.length; i++) {
        if (note.indexOf(ANKLE.words[i]) >= 0) { word = ANKLE.words[i]; break; }
      }
    }
    var out = {
      on: false, level: '', title: ANKLE.title, label: ANKLE.weeks + '주 · 주 ' + ANKLE.perWeek + '번',
      steps: [], reason: '', brief: '', note: '',
      source: ANKLE_SRC, sourceShort: ANKLE_SRC_SHORT, stats: ANKLE_STATS
    };
    if (!pain && !word) return out;

    out.on = true;
    out.level = painToday ? 'pain' : (pain ? 'past' : 'note');
    out.steps = ANKLE.steps.map(function (s) { return { name: s.name, how: s.how }; });
    if (painToday) {
      out.reason = PAIN_RULE.stop + ' 발목·발을 오늘 통증 부위로 남겼어요. 발목을 한 번 접질리면 같은 쪽을 또 접질리기 쉬워요. ' +
        '방향을 바꾸기 직전 발이 버텨 주는 힘(균형 감각)이 약해져 있기 때문입니다. ' +
        '통증이 ' + ANKLE.painSafeMax + '/10 이하로 내려오면 아래 1단계부터 주 ' + ANKLE.perWeek + '번 시작하세요.';
      out.note = '오늘은 붓기·통증부터 보세요. 통증이 ' + ANKLE.painSafeMax + '/10을 넘으면 연습하지 말고 냉찜질 10분만 하고, ' +
        '붓기가 크거나 체중을 못 실으면 진료를 먼저 받으세요.';
    } else if (pain) {
      /* 최근 일지에서 가져온 발목 — '오늘'이 아니라 그 날짜로 밝힙니다 */
      out.reason = painRecentLine(['발목'], ctx.painLast && ctx.painLast['발목']) +
        ' 오늘 골랐던 부위는 아니지만, 한 번 접질린 발목은 같은 쪽을 또 접질리기 쉬워요. ' +
        '방향을 바꾸기 직전 발이 버텨 주는 힘(균형 감각)이 약해져 있기 때문입니다. ' +
        '통증이 ' + ANKLE.painSafeMax + '/10 이하라면 아래 1단계부터 주 ' + ANKLE.perWeek + '번 시작하세요.';
      out.note = '오늘 발목이 아프면 연습하지 말고 냉찜질 10분만 하세요. 통증이 ' + ANKLE.painSafeMax + '/10을 넘거나 붓기가 크면 진료를 먼저 받으세요.';
    } else {
      out.reason = '메모에 ' + word + ' 말이 있어요. 한 번 접질린 발목은 같은 쪽을 또 접질리기 쉽습니다. ' +
        '방향을 바꾸기 직전 발이 버텨 주는 힘이 약해져 있어서인데, 균형 연습은 그 위험을 30%가량 줄였고 기구 없이 한 발 서기만으로도 효과가 있었어요.';
      out.note = '주 ' + ANKLE.perWeek + '번 · ' + ANKLE.weeks + '주를 채워야 위험이 줄어요. 통증이 ' + ANKLE.painSafeMax +
        '/10을 넘으면 그날은 쉬고, 붓기가 크거나 체중을 못 실으면 진료를 먼저 받으세요.';
    }
    out.brief = '한 번 접질린 발목은 균형 연습으로 재발 위험을 30%가량 줄일 수 있어요 — 한 발 서기부터 주 ' +
      ANKLE.perWeek + '번, ' + ANKLE.weeks + '주.';
    return out;
  }

  /* ---------- 몸통 코어 안정화 · 허리 과신전 보호 (bm-v1.156.0) ----------
   * [PHOM20] Phomsoupha & Laffaye (Sci Sports 35:189-199, 2020) — 부상이 훈련 후반(48%)에 몰리고,
   *   피로로 힘·고유수용감각이 떨어질 때 늘어나며, 결론이 '몸통이 하체 부상 예방에 기여하므로 이 부위에
   *   따로 주목하라'고 짚습니다. → 스매시·클리어처럼 몸통을 비트는 동작이 반복되는 종목에서 몸통이
   *   버텨 주지 못하면, 방향 전환 때 무릎까지 부하가 몰립니다.
   * [LEE05] 이종하 (JKMA 48(10):946-956, 2005) — '척추의 순간적인 과신전'이 척추용해증(분절 과운동성)의
   *   흔한 원인이고 요통은 운동 후반 피로 시 심해집니다. 재활 핵심은 과운동성 분절의 안정화 운동이며
   *   허리에 대한 수기치료·유연성 운동·스트레칭은 피하라고 적습니다.
   *   → 화면은 코트 말로만: '허리를 뒤로 젖히는 스트레칭 대신 배·엉덩이로 몸통 고정'. 논문 용어·수치는
   *     stats와 맨 아래 참고 논문 한 줄에만 둡니다.
   * 발동: 허리 통증(오늘/최근 일지) · 메모(허리·요통) · 약점(후위·스매시·클리어) · 강도 8 이상/90분 이상/
   *       주간 부하 급증. 같은 입력이면 항상 같은 결과(순수 함수) — 테스트가 이 성질을 씁니다. */
  var TRUNK_CORE = {
    title: '몸통 코어 · 허리 보호',
    label: '세 동작 · 약 8분',
    minutes: 8,
    hardIntensity: 8,      /* 강도 10점 중 8 이상이면 몸통에 부하는 큰 날 */
    longMinutes: 90,
    weakWords: ['후위', '스매시', '클리어'],
    noteWords: ['허리', '요통', '디스크'],
    caution: '허리를 뒤로 젖히는 스트레칭(엎드려 상체 들기·서서 뒤로 젖히기)은 오늘은 건너뛰세요.',
    source: 'Phomsoupha & Laffaye, Science & Sports 35:189-199, 2020 (DOI 10.1016/j.scispo.2020.01.002) · ' +
      '이종하, J Korean Med Assoc 48(10):946-956, 2005 (DOI 10.5124/jkma.2005.48.10.946)',
    sourceShort: '참고 논문 · Phomsoupha 2020 Science & Sports (부상 리뷰) · 이종하 2005 대한의학회지 (허리 과신전·안정화)',
    tiers: {
      low: {
        label: '초심·D조', hold: '10초 × 3번', side: '10초 × 좌우 2번', bridge: '10회 × 2세트',
        line: '초심·D조는 배에 힘이 들어간 채 10초만 버티는 것부터 — 숨을 참지 말고 세면서 하세요.'
      },
      mid: {
        label: 'C조~A조', hold: '15초 × 3번', side: '15초 × 좌우 2번', bridge: '12회 × 2세트',
        line: 'C조~A조는 15초 버티기 3번, 옆으로 버티기는 좌우 같은 시간 — 좌우 차이를 줄이는 게 목적이에요.'
      },
      high: {
        label: '선수부·자강', hold: '20초 × 3번', side: '20초 × 좌우 2번', bridge: '15회 × 2세트',
        line: '선수부·자강은 20초 버티기 3번까지 — 세트 사이 30초 쉬고, 마지막 세트에서도 허리가 뜨지 않는지 보세요.'
      }
    }
  };
  var TRUNK_CORE_STATS = {
    minutes: TRUNK_CORE.minutes,
    hardIntensity: TRUNK_CORE.hardIntensity,
    longMinutes: TRUNK_CORE.longMinutes,
    endOfSessionPct: 48,      /* [PHOM20] 훈련 후반에 생긴 부상 비중 */
    backSharePct: [11, 16]    /* [PHOM20] 전체 배드민턴 부상 중 허리·등 비중 */
  };

  /* trunkGuide(painList, weakSkills, ctx)
   *   ctx: { intensity, minutes, note, load:{zone}, level, todayPains, painLast }
   *   → { on, level:'pain'|'past'|'note'|'weak'|'load', title, label, minutes, tier, tierLabel,
   *       why[], reason, items[], advice, brief, stretchLine, rehabLine, note, source, sourceShort, stats } */
  function trunkGuide(painList, weakSkills, ctx) {
    ctx = ctx || {};
    var pains = (painList || []).filter(Boolean);
    var weak = (weakSkills || []).filter(Boolean);
    var intensity = ctx.intensity == null ? null : Number(ctx.intensity);
    var minutes = ctx.minutes == null ? null : Number(ctx.minutes);
    var noteText = String(ctx.note || '');
    var zone = (ctx.load && ctx.load.zone) || '';

    var backPain = pains.indexOf('허리') >= 0;
    /* 오늘 직접 고른 허리인지 — 최근 일지에서 가져온 통증이면 '오늘'이라고 쓰지 않습니다 */
    var backToday = backPain && (ctx.todayPains == null || ctx.todayPains.indexOf('허리') >= 0);
    var word = '';
    for (var i = 0; i < TRUNK_CORE.noteWords.length; i++) {
      if (noteText.indexOf(TRUNK_CORE.noteWords[i]) >= 0) { word = TRUNK_CORE.noteWords[i]; break; }
    }
    var weakSkill = '';
    for (var j = 0; j < weak.length && !weakSkill; j++) {
      var w = String(weak[j]);
      for (var k = 0; k < TRUNK_CORE.weakWords.length; k++) {
        if (w.indexOf(TRUNK_CORE.weakWords[k]) >= 0) { weakSkill = w; break; }
      }
    }
    var hardDay = intensity != null && intensity >= TRUNK_CORE.hardIntensity;
    var longDay = minutes != null && minutes >= TRUNK_CORE.longMinutes;
    var heavyWeek = zone === 'spike';

    var on = backPain || !!word || !!weakSkill || hardDay || longDay || heavyWeek;
    var level = '';
    if (backToday) level = 'pain';
    else if (backPain) level = 'past';
    else if (word) level = 'note';
    else if (weakSkill) level = 'weak';
    else if (hardDay || longDay || heavyWeek) level = 'load';

    var tier = brakeTierOf(ctx.level);
    var t = TRUNK_CORE.tiers[tier];

    if (!on) {
      /* 꺼진 날은 화면에 아무 문장도 남기지 않습니다(기존 화면 그대로) */
      return {
        on: false, level: '', title: '', label: '', minutes: 0, tier: tier, tierLabel: t.label,
        why: [], reason: '', items: [], advice: '', brief: '', stretchLine: '', rehabLine: '', note: '',
        source: '', sourceShort: '', stats: TRUNK_CORE_STATS
      };
    }

    var why = [];
    if (backToday) why.push('허리 통증');
    else if (backPain) why.push('최근 일지 허리 통증');
    if (word) why.push('메모 ‘' + word + '’');
    if (weakSkill) why.push(weakSkill + ' 약점');
    if (hardDay) why.push('강도 ' + intensity);
    if (longDay) why.push(minutes + '분');
    if (heavyWeek && !hardDay && !longDay) why.push('주간 부하 급증');

    /* 왜 이 세 동작인지 — 코트 말로 한 단락 (논문 용어·수치는 여기 없음) */
    var base = '스매시·클리어처럼 몸통을 비트는 동작이 반복되면 허리 아래쪽 마디가 앞뒤로 흔들리기 쉬워요. ' +
      '여기에 방향 전환까지 겹치면 몸통이 버텨 주지 못해 무릎에까지 부하가 몰립니다. ' +
      '그래서 허리를 뒤로 젖히는 스트레칭 대신 배와 엉덩이로 몸통을 고정하는 버티기로 받쳐 줍니다.';

    var reason = '';
    if (level === 'pain') {
      reason = '오늘 허리를 아픈 부위로 남겼어요. ' + base + ' ' + TRUNK_CORE.caution;
    } else if (level === 'past') {
      reason = painRecentLine(['허리'], ctx.painLast && ctx.painLast['허리']) + ' ' + base + ' ' + TRUNK_CORE.caution;
    } else if (level === 'note') {
      reason = '오늘 메모에 ‘' + word + '’이라고 적었어요. ' + base + ' ' + TRUNK_CORE.caution;
    } else if (level === 'weak') {
      reason = '오늘 ' + weakSkill + '을 약점으로 골랐어요. ' + base +
        ' 후위에서 몸을 젖혀 치는 샷이 많은 만큼, 코트 전후로 몸통 버티기를 넣어 주세요.';
    } else {
      reason = '오늘은 ' + (longDay ? minutes + '분' : hardDay ? '강도 ' + intensity : '주간 부하가 늘어난 주') +
        '로 몸통이 지치기 쉬운 날이에요. ' + base;
    }

    var advice = '';
    if (level === 'pain') {
      advice = '오늘은 스매시·클리어 개수를 절반으로. 허리를 젖히는 동작이 나오면 그 세트에서 끝내세요.';
    } else if (level === 'past') {
      advice = '최근에 아팠던 허리예요 — 오늘은 뒤로 젖히는 동작을 줄이고, 코트를 마친 뒤 세 동작으로 마무리하세요. 셔틀을 주울 때는 허리를 굽히지 말고 무릎을 굽혀 앉으세요.';
    } else if (level === 'note') {
      advice = '메모에 남긴 만큼 오늘은 뒤로 젖히는 동작을 줄이고, 코트 뒤 세 동작으로 허리를 먼저 받쳐 주세요.';
    } else if (level === 'weak') {
      advice = '코트 전 5분, 코트 후 5분 — 후위 샷을 많이 친 날은 세 동작을 한 번만 더 하세요.';
    } else {
      advice = '긴·센 날은 마지막에 허리가 먼저 풀려요 — 후반엔 스매시를 줄이고 코스로 승부하세요. 보강은 코트 뒤에 몰아서 하세요.';
    }

    var items = [
      {
        name: '배에 힘 주고 버티기 (' + t.hold + ')',
        how: '누워서 무릎을 굽히고 허리를 바닥에 붙입니다. 반대 팔·다리를 천천히 뻗었다 돌아오는데, 허리가 바닥에서 뜨면 거기까지만 — 숨은 참지 말고 세면서 하세요.',
        min: 3
      },
      {
        name: '옆으로 버티기 좌우 같은 시간 (' + t.side + ')',
        how: '옆으로 누워 팔꿈치와 발 옆면으로 버팁니다. 주로 치는 쪽만 길게 하지 말고 양쪽을 같은 시간으로 — 허리가 아래로 꺼지지 않게 배에 힘을 주세요.',
        min: 3
      },
      {
        name: '엉덩이 들기 (' + t.bridge + ')',
        how: '누워서 발바닥을 바닥에 대고 엉덩이를 들어 올려 허리·엉덩이가 일직선이 되게 합니다. 허리를 젖혀 올리지 말고 배에 힘을 준 채 엉덩이로만 들어요.',
        min: 2
      }
    ];

    var brief = '';
    if (level === 'pain' || level === 'past') {
      brief = '몸통 코어 — 허리를 뒤로 젖히는 스트레칭 대신 배에 힘 주고 버티기 ' + t.hold +
        ' + 옆으로 버티기 ' + t.side + ' + 엉덩이 들기 ' + t.bridge + '로 마무리하세요.';
    } else if (level === 'note') {
      brief = '몸통 코어 — 「' + word + '」이 남은 날은 뒤로 젖히기 대신 배에 힘 주고 버티기 ' + t.hold +
        ' + 옆으로 버티기 ' + t.side + ' + 엉덩이 들기 ' + t.bridge + '를 넣으세요.';
    } else {
      brief = '몸통 코어 — 몸통이 지친 날은 코트 뒤 배에 힘 주고 버티기 ' + t.hold + ' + 옆으로 버티기 ' +
        t.side + ' + 엉덩이 들기 ' + t.bridge + '로 허리를 받쳐 주세요.';
    }

    return {
      on: true,
      level: level,
      title: TRUNK_CORE.title,
      label: TRUNK_CORE.label,
      minutes: TRUNK_CORE.minutes,
      tier: tier,
      tierLabel: t.label,
      why: why,
      reason: reason,
      items: items,
      advice: advice,
      line: t.line,
      brief: brief,
      /* 맞춤처방(스트레칭 · 회복)에 한 줄로 들어가는 문장 */
      stretchLine: '허리 보호 — 뒤로 젖히는 스트레칭 대신 몸통 고정: 배에 힘 주고 버티기 ' + t.hold +
        ' · 옆으로 버티기 ' + t.side + ' · 엉덩이 들기 ' + t.bridge + '.',
      rehabLine: advice,
      note: '통증이 3일 넘게 이어지거나 다리로 저림이 내려오면 진료를 먼저 받으세요. 세 동작은 통증 3/10 이하에서만 하세요.',
      source: TRUNK_CORE.source,
      sourceShort: TRUNK_CORE.sourceShort,
      stats: TRUNK_CORE_STATS
    };
  }

  /* ---------- 스플릿 스텝 0.3초 반대발 밀기 · 포핸드 런지 무릎 보호 (bm-v1.156.0) ----------
   * [HSUEH16] Hsueh·Pan·Tsai (ISBS 2016) — 대학 엘리트 8명. 스플릿 스텝의 뜀은 상대 타구 후
   *   0.014~0.037초에 시작, 0.117~0.138초에 착지. 이동 방향의 반대쪽 다리가 주 추진 다리였고,
   *   상대 타구 후 0.3초 안에 최대 밀기 힘에 도달할 때 리턴이 효과적이었습니다.
   * [WANG24] Wang 외 (Bioengineering 11(5):501, 2024) — 포핸드 런지에서 스플릿 스텝을 먼저 밟으면
   *   발이 닿는 순간 고관절 벌림·돌림이 커지고 무릎 굽힘이 줄며, 첫 지면반력 피크의 하중률이 커집니다.
   * → 기존 SPLIT_STEP(반응 시간·스탠스 폭)과 이어 붙여, '가는 발만 뻗지 말고 착지 순간 반대발로
   *   바닥을 0.3초 안에 밀어 출발'을 급수·약점·무릎 통증에 맞춰 코칭합니다.
   * 같은 입력이면 항상 같은 결과(순수 함수). */
  var PUSH_OFF = {
    title: '스플릿 스텝 · 반대발 0.3초 밀기',
    label: '실전 드릴 · 약 8분',
    minutes: 8,
    hopSec: [0.014, 0.037],     /* [HSUEH16] 상대 타구 → 스플릿 스텝 뜀 */
    landSec: [0.117, 0.138],    /* [HSUEH16] 상대 타구 → 착지 */
    peakSec: 0.3,               /* [HSUEH16] 최대 밀기 힘 도달 한계 */
    footworkWords: ['풋워크', '수비'],
    forecourtWords: ['헤어핀', '드롭'],
    noteWords: ['풋워크', '스텝', '첫발', '출발', '반대발'],
    source: 'Hsueh, Pan & Tsai, ISBS Proceedings 34th Int. Conf. of Biomechanics in Sport, 2016 · ' +
      'Wang et al., Bioengineering 11(5):501, 2024 (DOI 10.3390/bioengineering11050501)',
    sourceShort: '참고 논문 · Hsueh 2016 ISBS (스플릿 스텝 시간·반대발 밀기) · Wang 2024 Bioengineering (포핸드 런지)',
    tiers: {
      low: {
        label: '초심~D조', drill: '첫발 세 방향', sets: '8개 × 2세트',
        how: '파트너가 앞·왼쪽·오른쪽으로만 셔틀을 보냅니다. 상대 라켓이 공에 닿으면 발을 살짝 띄웠다 내려 스플릿 스텝, 착지하자마자 가는 쪽 반대발로 바닥을 밀고 첫발. 8개씩 2세트.'
      },
      mid: {
        label: 'C~B조', drill: '네 방향 0.3초 첫발', sets: '12개 × 3세트',
        how: '네트 앞·양옆·뒤 네 방향으로 번갈아 12개. 상대 라켓이 공에 닿은 순간부터 밀고 나가기까지 셋을 세기 전에 끝나는지 폰 초시계로 확인하세요. 세트 사이 60초.'
      },
      high: {
        label: 'A~자강', drill: '멀티셔틀 첫발 반응', sets: '15개 × 3세트',
        how: '멀티셔틀 15개를 네 방향으로 흘려 보내고, 매번 스플릿 스텝 → 반대발 밀기 → 첫발 → 리턴. 마지막 5개는 지친 상태에서도 반대발이 먼저 밀리는지 보세요.'
      }
    }
  };
  var PUSH_OFF_STATS = {
    minutes: PUSH_OFF.minutes,
    hopSec: PUSH_OFF.hopSec,
    landSec: PUSH_OFF.landSec,
    peakSec: PUSH_OFF.peakSec,
    players: 8,
    directions: 6,
    stanceHeightRatio: SPLIT_STEP.stanceHeightRatio
  };
  /* 급수 → 스플릿 스텝 단계 (low 초심~D조 / mid C~B조 / high A조~자강) */
  function pushTierOf(level) {
    var tier = GRADE_TIER[gradeOf(level)];
    if (tier == null || tier < 0) return 'mid';
    return tier <= 1 ? 'low' : (tier >= 4 ? 'high' : 'mid');
  }

  /* pushOffGuide(painList, weakSkills, ctx)
   *   ctx: { note, level, todayPains, painLast }
   *   → { on, level:'knee'|'kneePast'|'footwork'|'forecourt'|'note', title, label, minutes,
   *       tierLabel, cue[], drills[], reason, advice, brief, note, source, sourceShort, stats } */
  function pushOffGuide(painList, weakSkills, ctx) {
    ctx = ctx || {};
    var pains = (painList || []).filter(Boolean);
    var weak = (weakSkills || []).filter(Boolean);
    var noteText = String(ctx.note || '');

    var kneePain = pains.indexOf('무릎') >= 0;
    var kneeToday = kneePain && (ctx.todayPains == null || ctx.todayPains.indexOf('무릎') >= 0);
    var footSkill = '';
    var foreSkill = '';
    for (var i = 0; i < weak.length && !footSkill; i++) {
      var w = String(weak[i]);
      for (var a = 0; a < PUSH_OFF.footworkWords.length; a++) {
        if (w.indexOf(PUSH_OFF.footworkWords[a]) >= 0) { footSkill = w; break; }
      }
    }
    for (var j = 0; j < weak.length && !foreSkill; j++) {
      var f = String(weak[j]);
      for (var b = 0; b < PUSH_OFF.forecourtWords.length; b++) {
        if (f.indexOf(PUSH_OFF.forecourtWords[b]) >= 0) { foreSkill = f; break; }
      }
    }
    var word = '';
    for (var k = 0; k < PUSH_OFF.noteWords.length; k++) {
      if (noteText.indexOf(PUSH_OFF.noteWords[k]) >= 0) { word = PUSH_OFF.noteWords[k]; break; }
    }

    var on = kneePain || !!footSkill || !!foreSkill || !!word;
    var level = '';
    if (kneeToday) level = 'knee';
    else if (kneePain) level = 'kneePast';
    else if (footSkill) level = 'footwork';
    else if (foreSkill) level = 'forecourt';
    else if (word) level = 'note';

    var tier = pushTierOf(ctx.level);
    var t = PUSH_OFF.tiers[tier];

    if (!on) {
      return {
        on: false, level: '', title: '', label: '', minutes: 0, tier: tier, tierLabel: t.label,
        cue: [], drills: [], reason: '', advice: '', brief: '', note: '',
        source: '', sourceShort: '', stats: PUSH_OFF_STATS
      };
    }

    /* 코트에서 바로 쓰는 코치 포인트 — 셔틀을 보고 뛰지 말고, 상대 라켓을 보고 미리 발을 띄웁니다 */
    var cue = [
      '상대 라켓이 셔틀에 닿는 순간 발이 살짝 떴다가 내려오게 — 뜨는 건 상대 타구 직후, 내려오는 순간이 출발 준비예요.',
      '착지하자마자 가는 쪽 반대발로 바닥을 밀기 — 가는 발만 뻗으면 반대발이 늦게 따라와 첫발이 안 나갑니다.',
      '밀고 나가는 데까지 0.3초 — 상대가 공을 떠난 뒤 셋을 세기 전에 이미 나가 있어야 해요. 폰으로 옆에서 찍어 첫발 순간을 확인하세요.'
    ];
    if (kneePain) {
      cue.push('포핸드 런지는 무릎이 발끝을 넘지 않게, 엉덩이를 낮게 내려 앉으며 나가기 — 스플릿 스텝을 먼저 밟으면 착지할 때 무릎이 덜 굽어요.');
    }

    var drills = [{
      name: t.drill,
      sets: t.sets,
      how: t.how
    }];

    var reason = '';
    if (kneeToday) {
      reason = '오늘 무릎을 아픈 부위로 남겼어요. 스플릿 스텝 없이 발부터 길게 뻗으면 착지할 때 그 힘이 앞무릎에 그대로 걸립니다. ' +
        '스플릿 스텝을 먼저 밟으면 발이 닿는 순간 엉덩이가 돌아가고 무릎이 덜 굽어서, 첫발도 빨라지고 무릎 부담도 줄어요.';
    } else if (kneePain) {
      reason = painRecentLine(['무릎'], ctx.painLast && ctx.painLast['무릎']) + ' ' +
        '스플릿 스텝 없이 발부터 길게 뻗으면 착지할 때 그 힘이 앞무릎에 그대로 걸립니다. 스플릿 스텝을 먼저 밟으면 착지 순간 무릎이 덜 굽어 첫발과 무릎을 같이 지킬 수 있어요.';
    } else if (level === 'footwork') {
      reason = '오늘 ' + footSkill + '를 약점으로 골랐어요. 풋워크가 느린 건 발이 느려서가 아니라 출발이 늦어서인 경우가 많아요. ' +
        '상대가 치는 순간 살짝 떴다 내려와(스플릿 스텝) 착지하자마자 가는 쪽 반대발로 바닥을 밀면, 가는 발만 뻗는 것보다 첫발이 훨씬 빨리 나갑니다.';
    } else if (level === 'forecourt') {
      reason = '오늘 ' + foreSkill + '를 약점으로 골랐어요. 헤어핀·드롭처럼 앞으로 나가야 하는 공은 발부터 나가면 늦습니다. ' +
        '스플릿 스텝으로 한 번 받아 준 뒤 반대발로 밀고 나가면 네트 앞에서 몸이 서고, 착지할 때 무릎도 덜 굽어요.';
    } else {
      reason = '메모에 ‘' + word + '’ 이야기가 있어요. 출발이 늦으면 공을 봐 놓고도 한 걸음 늦습니다. ' +
        '스플릿 스텝으로 한 번 받아 준 뒤 반대발로 밀고 나가면 첫발이 빨라지고, 착지할 때 무릎에 걸리는 힘도 줄어요.';
    }

    var advice = '';
    if (kneePain) {
      advice = '스플릿 스텝을 먼저 밟고 반대발로 밀어 나가되, 무릎이 발끝을 넘지 않게 엉덩이를 낮게 — 아프면 그 세트에서 끝내세요.';
    } else {
      advice = '상대 라켓이 공에 닿을 때 발을 살짝 띄웠다 내려 스플릿 스텝 — 착지하자마자 가는 쪽 반대발로 0.3초 안에 밀고 첫발. 가는 발만 뻗지 않기.';
    }

    var brief = '';
    if (kneePain) {
      brief = '무릎 보호 — 스플릿 스텝을 먼저 밟고 반대발로 0.3초 안에 밀어, 무릎이 발끝을 넘지 않게 나가세요. ' + t.drill + ' ' + t.sets + '.';
    } else {
      brief = '스플릿 스텝 — 상대가 치는 순간 살짝 떴다 내려와 가는 쪽 반대발로 0.3초 안에 바닥을 밀고 출발하세요. ' +
        t.drill + ' ' + t.sets + '.';
    }

    return {
      on: true,
      level: level,
      title: PUSH_OFF.title,
      label: PUSH_OFF.label,
      minutes: PUSH_OFF.minutes,
      tier: tier,
      tierLabel: t.label,
      cue: cue,
      drills: drills,
      reason: reason,
      advice: advice,
      brief: brief,
      drillLine: '풋워크 — 스플릿 스텝 뒤 반대발로 0.3초 안에 밀고 출발(' + t.drill + ' ' + t.sets + ').',
      note: '가는 발만 앞으로 뻗으면 반대발이 늦게 따라와 첫발이 밀리지 않아요. 스플릿 스텝 → 착지 → 반대발 밀기를 한 동작으로 묶어 익히세요.',
      source: PUSH_OFF.source,
      sourceShort: PUSH_OFF.sourceShort,
      stats: PUSH_OFF_STATS
    };
  }

  /* ---------- 스플릿 스텝 타이밍 · 첫 발 출발 (bm-v1.180.0) ----------
   * [SHIS25] Shishido H. & Nishijima T. (2025), PLoS ONE 20(1):e0316632
   *   (DOI: 10.1371/journal.pone.0316632) — BWF 세계선수권 2023 남자 단식 1~4위 4명·7경기 영상 분석.
   *   포핸드 후위로 움직일 때 스플릿 스텝 자리는 베이스 가까이(평균 42~55cm), 반응 시간
   *   (스플릿 스텝 → 첫 발이 땅에서 떨어질 때까지) 평균 0.25초, 스탠스 폭은 신장의 약 50%(0.51~0.52배).
   * [HSUEH16] Hsueh Y-C.·Pan K-M.·Tsai C-L. (2016), ISBS 34th Conference — 대학 엘리트 남자 8명·6방향.
   *   홉은 상대 타구 0.014~0.037초 뒤, 착지는 0.117~0.138초 뒤. 이동 방향의 반대쪽 다리가 주 추진 다리이고,
   *   상대 타구 0.3초 안에 최대 밀기 힘에 도달할 때 리턴이 효과적이었습니다.
   * [WANG24] Wang Y. 등 (2024), Bioengineering 11(5):501 (DOI: 10.3390/bioengineering11050501) —
   *   남자 18명 VICON + Kistler 힘판. 스플릿 스텝을 먼저 밟으면 포핸드 런지에서 착지 순간 고관절 벌림·돌림이
   *   커지고 무릎 굽힘이 줄며, 첫 지면반력 피크 부하율이 33.30→40.06 N/kg%로 커지고 첫·둘째 피크 간격이
   *   9.9→7.5%로 줄어 스트레치-쇼트닝 사이클 에너지를 씁니다(런지 효율·속도 향상).
   * → 화면에서는 '높이 뛰지 말고 상대 라켓이 공에 닿는 순간 살짝 떴다 조용히 착지 → 착지 즉시 반대발
   *   첫 발'을 코트 말로 안내하고, 0.02초·0.25초·0.3초 같은 수치는 선수부 톤과 stats·참고 한 줄에만 둡니다.
   *   반대발로 밀어 나가는 힘은 기존 PUSH_OFF 카드가 맡고, 이 카드는 '언제 뜨고 언제 내려오는가'만 봅니다.
   * 같은 입력이면 항상 같은 결과(순수 함수). */
  var SPLIT_STEP_STATS = {
    minutes: SPLIT_STEP.minutes,
    reactionSec: SPLIT_STEP.reactionSec,
    hopSec: SPLIT_STEP.hopSec,
    landSec: SPLIT_STEP.landSec,
    pushSec: SPLIT_STEP.pushSec,
    stanceHeightRatio: SPLIT_STEP.stanceHeightRatio,
    baseRadiusCm: SPLIT_STEP.baseRadiusCm,
    painSafeMax: SPLIT_STEP.painSafeMax,
    wangN: SPLIT_STEP.wangN,
    wangRateFrom: SPLIT_STEP.wangRateFrom, wangRateTo: SPLIT_STEP.wangRateTo,
    wangGapFrom: SPLIT_STEP.wangGapFrom, wangGapTo: SPLIT_STEP.wangGapTo,
    players: 8, directions: 6, /* [HSUEH16] */
    tiers: 3
  };
  /* 급수 → 스플릿 스텝 단계 (low 초심~D조 / mid C·B조 / high A조~자강) */
  function splitStepTierOf(level) {
    var tier = GRADE_TIER[gradeOf(level)];
    if (tier == null || tier < 0) return 'mid';
    return tier <= 1 ? 'low' : (tier >= 4 ? 'high' : 'mid');
  }
  SPLIT_STEP.tiers = {
    low: {
      label: '초심',
      line: '초심은 뛰는 높이보다 박자예요 — 상대 라켓이 공에 닿기 직전 살짝 굽혔다 펴며 착지하는 감각부터, 공 없이 10회 두 세트.',
      drills: [
        {
          name: '그림자 스플릿 박자', sets: '10회 × 2세트',
          how: '공 없이 라켓만 들고 서서, 파트너가 "지금!" 하는 순간 무릎과 발목을 살짝 굽혔다 펴며 발이 2~3cm만 떴다 내려오게 합니다. 높이 뛰지 말고 조용히 착지하는 것만 확인하세요.'
        },
        {
          name: '파트너 토스 첫 발', sets: '8개 × 2세트',
          how: '파트너가 앞·왼쪽·오른쪽으로 토스합니다. 공이 손에서 떠날 때 살짝 굽혔다 펴고, 착지하자마자 가는 쪽 반대발로 밀어 첫 발. 8개 중 공에 닿기 전에 도착한 개수를 세어 보세요.'
        }
      ]
    },
    mid: {
      label: 'C·D조',
      line: 'C·D조는 파트너 타구 박자에 착지를 맞추고, 착지에서 첫 발까지 끊기지 않게 — 12개씩 세 세트.',
      drills: [
        {
          name: '타구 박자 스플릿', sets: '12개 × 3세트',
          how: '파트너가 스매시·드롭·클리어를 번갈아 칩니다. 라켓이 공에 닿는 그 순간 발이 살짝 떴다 내려오게 — 미리 뛰면 정작 공이 왔을 때 발이 붙어 있습니다. 세트마다 늦게 뜬 개수를 세세요.'
        },
        {
          name: '네 방향 첫 발', sets: '12개 × 3세트',
          how: '앞·뒤·양옆 네 방향으로 번갈아. 착지음이 들린 뒤 첫 발이 나가기까지 셋을 세기 전에 끝나야 하고, 세트마다 한 번은 폰 초시계로 재 보세요.'
        },
        {
          name: '스탠스 폭 체크', sets: '10회 × 2세트',
          how: '거울 앞이나 폰 영상으로 스플릿 스텝 순간 두 발 간격을 봅니다. 신장의 절반 안팎이면 좋고, 무게는 뒤꿈치보다 발바닥 전체에 둡니다.'
        }
      ]
    },
    high: {
      label: '선수부·자강',
      line: '선수부·자강은 임팩트 0.02초 동기화 · 첫 발 0.25초 · 반대발 밀기 0.3초를 영상으로 확인 — 멀티셔틀 15개씩 세 세트.',
      drills: [
        {
          name: '멀티셔틀 6방향 임팩트 동기화', sets: '15개 × 3세트',
          how: '상대 타구 프레임부터 홉이 뜨기까지 0.02초 안쪽인지, 착지가 0.13초 안팎인지 240fps 영상으로 확인합니다. 반대발이 상대 타구 0.3초 안에 최대 힘으로 밀려야 첫 발이 살아납니다.'
        },
        {
          name: '스탠스 폭 · 베이스 위치', sets: '10회 × 2세트',
          how: '스탠스 폭을 신장의 0.51~0.52배로 맞추고, 서는 자리는 코트 중앙에서 42~55cm 안쪽. 폰 영상에 두 발 간격과 베이스 거리를 함께 남겨 세트마다 비교하세요.'
        },
        {
          name: '피로 세트 반대발 유지', sets: '15개 × 2세트',
          how: '마지막 5개를 지친 상태에서 — 홉이 높아지고 착지가 무거워지면 반대발 밀기가 늦어집니다. 세트마다 첫 발 반응이 0.25초를 넘는 개수를 세세요.'
        }
      ]
    }
  };
  /* 하체 통증이 남아 있는 날 — 높이 뛰는 홉 대신 낮은 굽힘(언웨이팅)과 보폭·반동 최소화 */
  SPLIT_STEP.guardDrills = [
    {
      name: '낮은 스플릿(언웨이팅)', sets: '10회 × 2세트',
      how: '뛰지 않습니다. 무릎과 발목을 살짝 굽혔다 펴며 발이 1~2cm만 뜨게, 착지는 더 조용히. 통증이 ' +
        SPLIT_STEP.painSafeMax + '/10 이하일 때만 하고 조금이라도 아프면 그 자리에서 멈추세요.'
    },
    {
      name: '보폭 줄인 첫 발', sets: '8개 × 2세트',
      how: '첫 발 보폭을 평소의 70%로, 몸을 앞뒤로 흔드는 반동은 최소로. 파트너는 가까운 거리로만 토스합니다 — 개수보다 착지가 조용한지가 목표예요.'
    }
  ];

  /* splitStepGuide(painList, weakSkills, ctx)
   *   ctx: { note, level, todayPains, painLast, pause, footDone, intensity, minutes, withPushOff }
   *   → { on, level:'weak'|'note'|'guard'|'load', title, label, minutes, tier, tierLabel, guarded, paused,
   *       why[], cue[], drills[], reason, advice, brief, line, guardLine, linkLine, note, rehabLine,
   *       source, sourceShort, stats }
   * 켜지는 조건: 약점·메모에 풋워크·스텝·스플릿·발놀림·출발·반응·수비·리시브·런지·늦,
   *   최근 무릎·발목·아킬레스건·발바닥·발·종아리·정강이 통증(guard), 오늘 풋워크를 센·긴 날(load).
   * 오늘 하체 통증으로 드릴을 쉬는 날(ctx.pause)은 paused=true — 화면은 pause 카드 한 장이 맡습니다. */
  function splitStepGuide(painList, weakSkills, ctx) {
    ctx = ctx || {};
    var pains = (painList || []).filter(Boolean);
    var weak = (weakSkills || []).filter(Boolean);
    var noteText = String(ctx.note || '');

    var skill = '';
    for (var i = 0; i < weak.length && !skill; i++) {
      var w = String(weak[i]);
      for (var a = 0; a < SPLIT_STEP.words.length; a++) {
        if (w.indexOf(SPLIT_STEP.words[a]) >= 0) { skill = w; break; }
      }
    }
    var word = '';
    for (var k = 0; k < SPLIT_STEP.words.length; k++) {
      if (noteText.indexOf(SPLIT_STEP.words[k]) >= 0) { word = SPLIT_STEP.words[k]; break; }
    }
    var guardPain = pains.filter(function (p) { return SPLIT_STEP.guardAreas.indexOf(p) >= 0; });
    var guardToday = guardPain.filter(function (p) {
      return ctx.todayPains == null || ctx.todayPains.indexOf(p) >= 0;
    });
    var guarded = guardPain.length > 0;
    /* 오늘 직접 고른 약점인지 — 지난 일지 약점으로 켜진 날은 진단 앞자리를 밀지 않습니다 */
    var todaySkill = !!skill && (ctx.todayWeak == null ? true : ctx.todayWeak.some(function (x) { return String(x) === String(skill); }));
    /* 오늘 풋워크를 세게·길게 한 날 — 지친 끝에 홉이 높아지고 착지가 무거워지는지 보는 조건 */
    var loadOn = !skill && !word && !guardPain.length && !!ctx.footDone &&
      ((ctx.intensity != null && ctx.intensity >= 8) || (ctx.minutes != null && ctx.minutes >= 90));

    var on = !!skill || !!word || loadOn || guardPain.length > 0;
    var level = skill ? 'weak' : (word ? 'note' : (guardPain.length ? 'guard' : (loadOn ? 'load' : '')));

    var tier = splitStepTierOf(ctx.level);
    var t = SPLIT_STEP.tiers[tier];

    if (!on) {
      return {
        on: false, level: '', today: false, title: '', label: '', minutes: 0, tier: tier, tierLabel: t.label,
        guarded: false, paused: false, why: [], cue: [], drills: [], reason: '', advice: '', brief: '',
        line: '', guardLine: '', linkLine: '', note: '', rehabLine: '',
        source: '', sourceShort: '', stats: SPLIT_STEP_STATS
      };
    }

    var why = [];
    if (word) why.push('메모 ‘' + word + '’');
    if (skill) why.push(skill + ' 약점');
    if (guardToday.length) why.push('오늘 ' + guardToday.join('·') + ' 통증');
    else if (guardPain.length) why.push('최근 일지 ' + guardPain.join('·') + ' 통증');
    if (loadOn) why.push('오늘 풋워크 고강도');

    /* 코트에서 바로 쓰는 코치 포인트 — 높이가 아니라 타이밍 */
    var cue = [
      '① 상대 라켓이 셔틀에 닿는 순간 발이 살짝 떴다 내려오기 — 높이 뛰지 말고 2~3cm. 상대가 치기 전에 미리 뛰면 정작 공이 왔을 때 발이 붙어 있습니다.',
      '② 발은 어깨보다 조금 넓게, 무게는 발바닥 전체로 — 상위 선수들의 스탠스 폭은 신장의 절반 안팎이었어요. 무릎은 살짝 굽힌 채로 기다립니다.',
      '③ 서는 자리는 코트 중앙(베이스) 가까이 — 상위 선수들은 베이스에서 한 뼘 안쪽에서 기다렸습니다. 뒤에 붙어 있으면 앞 공에 늦어요.',
      '④ 착지한 뒤 가는 쪽 반대발로 밀고 첫 발 — 착지한 발로 밀면 몸이 반대로 돌아 첫 발이 늦습니다.'
    ];
    if (tier === 'high') {
      cue.push('⑤ 임팩트 0.02초 동기화 · 첫 발 0.25초 · 반대발 밀기 0.3초 — 240fps로 상대 타구 프레임과 첫 발 프레임을 세어 보세요.');
    }
    if (guarded) {
      cue.push('오늘은 높이 뛰는 홉 대신 낮게 굽혔다 펴는 스플릿으로, 보폭과 반동을 줄입니다. 통증이 ' +
        SPLIT_STEP.painSafeMax + '/10 이하일 때만, 조금이라도 아프면 바로 멈춥니다.');
    }

    var drills = guarded ? SPLIT_STEP.guardDrills.slice() : t.drills.slice();
    var firstSets = drills[1] ? drills[1].sets : (drills[0] ? drills[0].sets : '');

    var base = '스플릿 스텝은 높이 뛰는 동작이 아니라 상대 타구에 발을 맞추는 동작이에요. ' +
      '이 박자가 늦으면 공을 봐 놓고도 한 걸음 늦고, 반대로 미리 뛰면 정작 공이 왔을 때 발이 붙어 있습니다. ' +
      '상위 선수들은 상대 라켓이 셔틀에 닿는 순간 발이 살짝 떴다가 착지했고, 착지한 자리에서 바로 첫 발이 나갔습니다.';

    var reason = '';
    if (level === 'weak') {
      reason = '오늘 ' + withJosa(skill, '을', '를') + ' 약점으로 골랐어요. 풋워크가 느린 건 다리 힘보다 출발 타이밍인 경우가 많아요. ' + base +
        (skill.indexOf('수비') >= 0
          ? ' 수비가 밀리는 날은 대개 첫 발이 늦어 상대 공격을 정면으로 받습니다 — 뜨고 내려오는 박자만 맞아도 한 걸음이 먼저 나갑니다.'
          : (skill.indexOf('리시브') >= 0
            ? ' 리시브는 상대 라켓을 보고 뜨는 순간에 갈라집니다 — 서브가 날아온 뒤에 뜨면 이미 늦어요.'
            : ''));
    } else if (level === 'note') {
      reason = '메모에 ‘' + word + '’라고 적었어요. ' + base +
        ' 오늘은 뜨는 시점과 착지 소리 이 두 가지만 확인해 보세요.';
    } else if (level === 'guard') {
      reason = painRecentLine(guardPain, ctx.painLast && ctx.painLast[guardPain[0]]) + ' ' + base +
        ' 다만 오늘은 그 부위를 지키게 높이 뛰지 않고, 낮게 굽혔다 펴는 스플릿으로 박자만 가져옵니다.';
    } else {
      reason = '오늘 풋워크를 ' + (ctx.minutes != null ? ctx.minutes + '분 · ' : '') +
        '강도 ' + (ctx.intensity != null ? ctx.intensity : '-') + '/10으로 했어요. ' + base +
        ' 지친 끝에는 홉이 높아지고 착지가 무거워지는데, 그러면 반대발로 미는 힘이 늦어져 첫 발이 그만큼 밀립니다.';
    }

    var advice = guarded
      ? '높이 뛰지 말고 무릎·발목만 살짝 굽혔다 펴는 낮은 스플릿 + 보폭 70% 첫 발. 통증 ' + SPLIT_STEP.painSafeMax + '/10 이하에서만.'
      : '상대 라켓이 공에 닿을 때 발이 살짝 떴다 조용히 착지, 착지하자마자 가는 쪽 반대발로 첫 발. ' +
        drills[1].name + ' ' + firstSets + '부터.';

    var brief = guarded
      ? '스플릿 타이밍 — 무릎·발목이 아팠던 기록이 있어 오늘은 높이 뛰지 않고 낮게 굽혔다 펴는 스플릿 + 보폭 70%.'
      : '스플릿 타이밍 — 상대 라켓이 공에 닿을 때 살짝 떴다 조용히 착지, 착지 즉시 반대발로 첫 발. 미리 뛰면 오히려 늦습니다.';

    var guardLine = guarded
      ? (guardToday.length ? '오늘 ' : '최근 일지에서 ') + guardPain.join('·') + '을 아픈 부위로 남겼어요. ' + PAIN_RULE.stop +
        ' 통증이 ' + SPLIT_STEP.painSafeMax + '/10 이하로 내려오면 아래 낮은 스플릿부터, 그 뒤에 타구 박자 스플릿을 넣으세요.'
      : '';

    return {
      on: true,
      level: level,
      today: todaySkill,
      title: SPLIT_STEP.title,
      label: SPLIT_STEP.label,
      minutes: SPLIT_STEP.minutes,
      tier: tier,
      tierLabel: t.label,
      guarded: guarded,
      paused: !!ctx.pause,
      why: why,
      cue: cue,
      drills: drills,
      reason: reason,
      advice: advice,
      brief: brief,
      short: brief,
      line: t.line,
      guardLine: guardLine,
      /* 반대발로 밀어 나가는 힘은 기존 카드가 맡습니다 — 같은 화면에서 두 카드가 겹쳐 보이지 않게 한 줄로 잇습니다 */
      linkLine: ctx.withPushOff
        ? '반대발로 밀어 나가는 힘은 바로 위 ‘스플릿 스텝 · 반대발 0.3초 밀기’ 카드에서 이어서 보세요. 여기서는 뜨고 내려오는 타이밍만 봅니다.'
        : '',
      note: '뜨는 높이보다 타이밍이에요 — 상대가 공을 떠난 직후 발이 살짝 떠서 곧바로 착지하고, 착지한 발이 아니라 반대발로 밀어 첫 발이 나갑니다. 착지가 조용해야 그 힘으로 바로 밀 수 있어요.',
      rehabLine: guarded
        ? '스플릿 타이밍 — 낮은 스플릿 10회 × 2세트(높이 뛰지 않기) + 보폭 70% 첫 발 8개 × 2세트.'
        : '스플릿 타이밍 — 타구 박자 스플릿 12개 × 2세트 + 반대발 첫 발 10개 × 2세트.',
      source: SPLIT_STEP.sourceAll,
      sourceShort: SPLIT_STEP.sourceShort,
      stats: SPLIT_STEP_STATS
    };
  }

  /* ---------- 전위 런지 착지 · 무릎·발목 부상 예방 (bm-v1.184.0) ----------
   * [LAM20] Lam W-K., Wong D.W-C. & Lee W.C-C. (2020), PeerJ 8:e10300
   *   (DOI: 10.7717/peerj.10300) — 배드민턴 런지 하지 생체역학 체계적 문헌 고찰(논문 20편, 2020-09까지).
   *   · 런지에서 선수 몸에 걸리는 충격은 체중의 최대 약 2.5배(Phomsoupha & Laffaye 2015를 인용).
   *   · 고급 선수는 착지 충격을 흡수하는 힘이 좋고 앞꿈치 안쪽(medial forefoot·hallux)에 부하가 실리지만
   *     (Mei et al. 2017 — 이 고찰에 포함), 동호인은 뒤꿈치 바깥쪽 부하가 큽니다.
   *     → 코트에서는 '뒤꿈치 바깥쪽으로 먼저 닿아 엄지발가락 쪽으로 굴려 옮기기'로 안내합니다.
   *   · 런지 내내 코어·무릎의 동적 안정성이 요구되고, 근피로가 쌓이면 그 흡수 능력이 떨어집니다.
   * [FU17] Fu L., Ren F. & Baker J.S. (2017), BioMed Res Int 2017:5397656
   *   (DOI: 10.1155/2017/5397656) — 남자 16명(선수부 8 · 동호인 8), 3D 동작분석·힘판, 최대 포핸드 런지.
   *   · 동호인 — 발목 관상면 가동범위와 내번(inversion) 모멘트가 커 발목 염좌 위험이 큽니다.
   *   · 선수부 — 무릎 시상·관상면 모멘트가 커 무릎 인대(전방십자인대·슬개건) 과사용 위험이 큽니다.
   *   → 급수 분기의 근거: 초심은 '발목이 안으로 꺾이지 않기', 선수부는 '깊게 들어가도 무릎 정렬'.
   * [CHEN20] Chen et al. (2020), Sports Biomechanics (DOI: 10.1080/14763141.2020.1749720) —
   *   포핸드·백핸드 전위 런지 비교. 포핸드 런지는 급감속 때 발목 압박(압축) 힘이 더 크고,
   *   백핸드 런지는 착지 순간 엉덩이 좌우 가동범위가 커 자세 안정성 부담이 큽니다.
   * → 기존 카드와 역할을 나눕니다. 반대발 밀기(PUSH_OFF)·뜨는 타이밍(SPLIT_STEP)·점프 착지(LANDING_ACHILLES)는
   *   그대로 두고, 이 카드는 '런지로 들어가 멈추는 1초'(무릎 정렬·발바닥 순서·2단 복귀)만 봅니다.
   * 화면에는 '체중의 두 배 반'·'보폭 70%'·'뒤꿈치 바깥 → 앞꿈치 안쪽' 같은 코트 말만 두고,
   * 배수·모멘트·DOI는 stats와 참고 논문 한 줄에만 둡니다.
   * 같은 입력이면 항상 같은 결과(순수 함수). */
  var LUNGE_BRAKE = {
    title: '전위 런지 착지 · 무릎·발목 보호',
    label: '런지 감속 · 약 9분',
    minutes: 9,
    bodyWeightX: 2.5,                                                 /* [LAM20] 런지 착지 충격 ≈ 체중 2.5배 */
    achillesX: [LOWER_RISK.achillesBwMin, LOWER_RISK.achillesBwMax],    /* [LAM20] 전위 런지 제동 시 아킬레스건 6~12배 */
    patellarX: LOWER_RISK.patellarBw,                                 /* [LAM20] 슬개건 5배 */
    footOutDeg: LOWER_RISK.toeOutDeg,                                 /* 앞발 각도는 기존 관절 보호(toe-out 20도)와 같은 값 */
    stridePct: 100, guardStridePct: 70,                               /* 통증·피로 날 보폭 */
    holdSec: 1, painSafeMax: 3,
    hardIntensity: 8, longMinutes: 90, streakDays: 5,
    weakWords: ['런지', '전위', '헤어핀', '드롭'],
    noteWords: ['런지', '전위', '앞으로 나', '앞으로 뻗', '네트 앞'],
    painAreas: ['무릎', '발목', '아킬레스건', '발바닥'],
    eliteN: 8, amateurN: 8,                                           /* [FU17] 남자 16명 */
    source: 'Lam, Wong & Lee, PeerJ 8:e10300, 2020 (DOI 10.7717/peerj.10300) · ' +
      'Fu, Ren & Baker, BioMed Res Int 2017:5397656 (DOI 10.1155/2017/5397656) · ' +
      'Chen et al., Sports Biomech, 2020 (DOI 10.1080/14763141.2020.1749720)',
    sourceShort: '참고 논문 · Lam 2020 PeerJ (런지 착지 충격·뒤꿈치 바깥→앞꿈치 안쪽) · ' +
      'Fu 2017 BioMed Res Int (동호인 발목·선수부 무릎) · Chen 2020 Sports Biomech (포핸드·백핸드 런지)',
    tiers: {
      low: {
        label: '초심',
        line: '초심은 보폭 70%에서 뒤꿈치 바깥쪽 → 앞꿈치 안쪽으로 굴려 멈추는 감각부터 — 8개씩 두 세트.',
        drills: [
          {
            name: '제자리 런지 착지 · 1초 멈춤', sets: '8회 × 2세트',
            how: '공 없이 한 발을 앞으로 반보만 내디디고, 뒤꿈치 바깥쪽 → 발바닥 전체 → 엄지발가락 순서로 1초에 걸쳐 천천히 체중을 옮깁니다. 무릎은 발끝이 가리키는 방향 그대로, 발끝보다 많이 앞으로 나가지 않게. 1초 멈춰 섰다가 일어나고 좌우 번갈아 8회씩.'
          },
          {
            name: '파트너 토스 전위 런지', sets: '8개 × 2세트',
            how: '파트너가 네트 앞쪽으로만 낮게 토스합니다. 보폭 70%로 들어가 뒤꿈치 바깥 → 앞꿈치 안쪽 순서로 멈춰 서고, 발목이 안쪽으로 꺾이면 그 공은 세지 말고 다시. 8개 중 몇 개가 조용히 멈췄는지 세어 보세요.'
          }
        ]
      },
      mid: {
        label: 'C·D조·동호인',
        line: 'C·D조·동호인은 뒤꿈치 바깥 → 앞꿈치 안쪽 굴림과 2단 복귀를 12개씩 세 세트 — 발목이 안으로 꺾인 개수를 세어 보세요.',
        drills: [
          {
            name: '뒤꿈치 바깥 → 앞꿈치 안쪽 롤링', sets: '12회 × 2세트',
            how: '제자리에서 앞발 뒤꿈치를 살짝 들었다가 바깥쪽 모서리부터 닿게 하고, 1초에 걸쳐 발바닥 전체 → 엄지발가락 쪽으로 체중을 옮깁니다. 소리가 날 만큼 콕 박으면 실패 — 조용히 구르는 것만 확인하세요.'
          },
          {
            name: '토스 전위 런지 · 2단 복귀', sets: '12개 × 3세트',
            how: '파트너 토스로 네트 앞 런지 → 1초 멈춤 → ① 뒤로 반보 물러나 체중을 뒤 발로 넘기고 ② 작은 스텝으로 베이스 복귀. 세트마다 발목이 안으로 꺾인 개수와 무릎이 발끝을 넘긴 개수를 세세요.'
          },
          {
            name: '백핸드 전위 런지 · 몸통 고정', sets: '10개 × 2세트',
            how: '백핸드로 받아야 하는 공을 네트 앞에 토스합니다. 갈비뼈가 흔들리지 않게 배에 힘을 주고 들어가, 앞발이 닿는 순간 몸통이 돌아가면 그 공은 다시. 좌우 각 10개.'
          }
        ]
      },
      high: {
        label: '선수부·자강',
        line: '선수부·자강은 깊은 런지에서도 무릎 정렬·백핸드 런지 코어 고정·지친 세트까지 — 15개씩 세 세트.',
        drills: [
          {
            name: '깊은 전위 런지 감속 · 무릎 정렬', sets: '12회 × 3세트',
            how: '평소 보폭의 90%까지 들어가 1초 멈춥니다. 앞무릎이 발끝 방향을 벗어나 안쪽으로 말리지 않는지, 뒤꿈치가 들리지 않는지 폰 영상으로 확인하세요. 감속이 급하면 보폭을 10% 줄입니다.'
          },
          {
            name: '백핸드 전위 런지 · 코어 고정', sets: '15개 × 3세트',
            how: '백핸드 리시브 상황을 만들어 네트 앞 런지 → 1초 멈춤 → 복귀. 착지 순간 몸통이 돌아가면 무릎과 발목이 같이 흔들리니, 배에 힘을 준 채 갈비뼈와 골반이 함께 움직이게 하세요.'
          },
          {
            name: '피로 세트 런지 착지 유지', sets: '15개 × 3세트',
            how: '멀티셔틀로 15개를 앞쪽으로 몰아 준 뒤, 마지막 5개에서도 뒤꿈치 바깥 → 앞꿈치 안쪽 순서와 무릎 정렬이 남는지 봅니다. 지친 끝에 뒤꿈치부터 콕 박히면 그 세트에서 끝내세요.'
          }
        ]
      }
    }
  };
  var LUNGE_BRAKE_STATS = {
    minutes: LUNGE_BRAKE.minutes,
    bodyWeightX: LUNGE_BRAKE.bodyWeightX,
    achillesX: LUNGE_BRAKE.achillesX,
    patellarX: LUNGE_BRAKE.patellarX,
    footOutDeg: LUNGE_BRAKE.footOutDeg,
    guardStridePct: LUNGE_BRAKE.guardStridePct,
    holdSec: LUNGE_BRAKE.holdSec,
    painSafeMax: LUNGE_BRAKE.painSafeMax,
    hardIntensity: LUNGE_BRAKE.hardIntensity, longMinutes: LUNGE_BRAKE.longMinutes,
    streakDays: LUNGE_BRAKE.streakDays,
    eliteN: LUNGE_BRAKE.eliteN, amateurN: LUNGE_BRAKE.amateurN,
    tiers: 3
  };
  /* 급수 → 런지 단계 (low 초심·D조 / mid C·B·A조(동호인) / high 선수부·자강) */
  function lungeTierOf(level) {
    var tier = GRADE_TIER[gradeOf(level)];
    if (tier == null || tier < 0) return 'mid';
    return tier <= 1 ? 'low' : (tier >= 5 ? 'high' : 'mid');
  }
  /* 하체 통증·피로가 있는 날 — 보폭 70% · 뒤꿈치 롤링 감속 · 2단계 리커버리 */
  LUNGE_BRAKE.guardDrills = [
    {
      name: '보폭 70% 런지 착지', sets: '8회 × 2세트',
      how: '보폭을 평소의 70%로만 줄이고, 뒤꿈치 바깥쪽부터 굴려 조용히 멈춥니다. 통증 ' +
        LUNGE_BRAKE.painSafeMax + '/10 이하일 때만 하고, 조금이라도 아프면 그 자리에서 멈추세요.'
    },
    {
      name: '뒤꿈치 롤링 감속', sets: '8회 × 2세트',
      how: '제자리에서 앞발 뒤꿈치 바깥 모서리로 먼저 닿게 한 뒤, 1초에 걸쳐 발바닥 전체 → 엄지발가락 쪽으로 천천히 체중을 옮깁니다. ' +
        '소리가 나지 않을 만큼 조용히 — 멈추는 힘을 한 번에 받지 않고 나눠 받는 연습이에요.'
    },
    {
      name: '2단계 리커버리', sets: '8회 × 2세트',
      how: '런지에서 바로 일어나지 말고 ① 뒤로 반보 물러나 체중을 뒤 발로 넘기고 ② 작은 스텝으로 베이스로 돌아옵니다. ' +
        '무릎과 발목에 남는 힘을 두 번에 나눠 빼는 방법이에요.'
    }
  ];

  /* lungeGuide(painList, weakSkills, ctx)
   *   ctx: { note, level, todayPains, painLast, intensity, minutes, streakDays, pause }
   *   → { on, level:'weak'|'note'|'pain'|'past'|'load', title, label, minutes, tier, tierLabel, guarded, paused,
   *       why[], cue[], drills[], reason, advice, brief, short, line, guardLine, rehabLine, note, source, sourceShort, stats }
   * 켜지는 조건: 약점 런지·전위·헤어핀·드롭, 메모(런지·전위·앞으로 나가·앞으로 뻗·네트 앞),
   *   최근 무릎·발목·아킬레스건·발바닥 통증(pain/past), 고강도(8+)·긴 날(90분+)이면서 5일 넘게 이어진 날(load).
   * 통증·연속 피로가 있으면 깊은 풀 런지 대신 보폭 70%·뒤꿈치 롤링·2단 복귀로 자동 하향합니다(guarded).
   * 오늘 하체 통증으로 드릴을 쉬는 날(ctx.pause)은 paused=true — 화면은 pause 카드 한 장이 맡습니다. */
  function lungeGuide(painList, weakSkills, ctx) {
    ctx = ctx || {};
    var pains = (painList || []).filter(Boolean);
    var weak = (weakSkills || []).filter(Boolean);
    var noteText = String(ctx.note || '');
    var intensity = ctx.intensity == null ? null : Number(ctx.intensity);
    var minutes = ctx.minutes == null ? null : Number(ctx.minutes);
    var streak = ctx.streakDays == null ? null : Number(ctx.streakDays);

    var skill = '';
    for (var i = 0; i < weak.length && !skill; i++) {
      var w = String(weak[i]);
      for (var a = 0; a < LUNGE_BRAKE.weakWords.length; a++) {
        if (w.indexOf(LUNGE_BRAKE.weakWords[a]) >= 0) { skill = w; break; }
      }
    }
    var word = '';
    for (var k = 0; k < LUNGE_BRAKE.noteWords.length; k++) {
      if (noteText.indexOf(LUNGE_BRAKE.noteWords[k]) >= 0) { word = LUNGE_BRAKE.noteWords[k]; break; }
    }
    var hot = pains.filter(function (p) { return LUNGE_BRAKE.painAreas.indexOf(p) >= 0; });
    /* 오늘 직접 고른 부위인지 — 최근 일지에서 가져온 통증이면 '오늘'로 적지 않습니다 */
    var hotToday = hot.filter(function (p) {
      return ctx.todayPains == null || ctx.todayPains.indexOf(p) >= 0;
    });
    var hardDay = intensity != null && intensity >= LUNGE_BRAKE.hardIntensity;
    var longDay = minutes != null && minutes >= LUNGE_BRAKE.longMinutes;
    var streakDay = streak != null && streak >= LUNGE_BRAKE.streakDays;
    var loadOn = streakDay && (hardDay || longDay);

    var on = !!skill || !!word || hot.length > 0 || loadOn;
    var level = skill ? 'weak' : (word ? 'note' : (hotToday.length ? 'pain' : (hot.length ? 'past' : (loadOn ? 'load' : ''))));
    var guarded = hot.length > 0 || loadOn;

    var tier = lungeTierOf(ctx.level);
    var t = LUNGE_BRAKE.tiers[tier];

    if (!on) {
      /* 꺼진 날은 화면에 아무 문장도 남기지 않습니다(기존 화면 그대로) */
      return {
        on: false, level: '', title: '', label: '', minutes: 0, tier: tier, tierLabel: t.label, guarded: false,
        paused: false, why: [], cue: [], drills: [], reason: '', advice: '', brief: '', short: '', line: '',
        guardLine: '', rehabLine: '', note: '', source: '', sourceShort: '', stats: LUNGE_BRAKE_STATS
      };
    }

    var why = [];
    if (skill) why.push(skill + ' 약점');
    if (word) why.push('메모 ‘' + word + '’');
    if (hotToday.length) why.push('오늘 ' + hotToday.join('·') + ' 통증');
    else if (hot.length) why.push('최근 일지 ' + hot.join('·') + ' 통증');
    if (loadOn) why.push((hardDay ? '강도 ' + intensity : minutes + '분') + ' · ' + streak + '일 연속');

    /* 코트에서 바로 쓰는 코치 포인트 — 들어가는 보폭 → 무릎 정렬 → 발바닥 순서 → 복귀 */
    var cue = [
      '① 들어가는 보폭은 앞발이 무릎 아래에 오는 만큼만 — 보폭이 길수록 멈추는 힘이 무릎·발목에 그대로 걸립니다. 긴 공은 보폭으로 따라가지 말고 두 걸음으로 나눠 들어가세요.',
      '② 무릎은 발끝이 가리키는 방향 그대로 — 서 있을 때 무릎이 발끝을 살짝 덮는 정도가 기준이에요. 무릎이 발끝보다 훨씬 앞으로 나가거나 안쪽으로 말리면 그 힘이 무릎 안쪽 인대로 몰립니다.',
      '③ 착지는 뒤꿈치 바깥쪽 → 발바닥 전체 → 엄지발가락 안쪽 순서로 1초 — 뒤꿈치로 콕 박으면 체중의 두 배 반이 한 번에 걸립니다. 굴려서 나누면 그 힘이 앞꿈치 안쪽으로 퍼집니다.',
      '④ 멈춘 자리에서 바로 서지 말고 반보 물러나 2단으로 복귀 — 런지에서 그대로 일어나면 무릎이 앞으로 밀리고 발목이 접질리는 쪽으로 꺾입니다.'
    ];
    if (tier === 'low') {
      cue.push('⑤ 초심은 발목이 안쪽으로 꺾이지 않는 것부터 — 뒤꿈치를 바깥으로 살짝 열어 딛고, 발 안쪽이 들리면 보폭을 더 줄이세요.');
    } else if (tier === 'mid') {
      cue.push('⑤ 동호인은 뒤꿈치 바깥쪽에 힘이 몰리기 쉬워요 — 소리가 나면 아직 콕 박은 것이니, 앞꿈치 안쪽까지 굴려 옮긴 개수만 세어 보세요.');
    } else {
      cue.push('⑤ 선수부는 깊게 들어가도 무릎 정렬과 백핸드 런지의 몸통 고정이 남는지 — 240fps 영상으로 착지 프레임에서 앞무릎과 발끝 방향을 겹쳐 보세요.');
    }
    if (guarded) {
      cue.push('오늘은 보폭 ' + LUNGE_BRAKE.guardStridePct + '%로 줄이고 뒤꿈치 롤링으로 멈춘 뒤 2단으로 복귀 — 통증 ' +
        LUNGE_BRAKE.painSafeMax + '/10 이하일 때만, 조금이라도 아프면 바로 멈춥니다.');
    }

    var drills = guarded ? LUNGE_BRAKE.guardDrills.slice() : t.drills.slice();
    var second = drills[1] ? drills[1] : drills[0];

    /* 왜 이 순서인지 — 코트 말로 (배수·모멘트·DOI 없음) */
    var base = '런지로 들어가 멈추는 순간 발에 걸리는 힘은 체중의 두 배 반까지 오릅니다. ' +
      '그 힘을 어디로 받느냐가 무릎·발목 부상을 가르는데, 뒤꿈치로 한 번에 박으면 뒤꿈치와 아킬레스건에, ' +
      '무릎이 안으로 말리면 무릎 안쪽 인대에 그대로 몰립니다.';

    var reason = '';
    if (level === 'weak') {
      reason = '오늘 ' + withJosa(skill, '을', '를') + ' 약점으로 골랐어요. ' + base +
        (tier === 'low'
          ? ' 초심은 착지할 때 발목이 안으로 꺾이는 힘이 커서 발목을 접질리기 쉬워요 — 보폭을 줄이고 뒤꿈치를 바깥으로 두는 것부터가 예방입니다.'
          : (tier === 'high'
            ? ' 선수부는 깊게 들어가며 무릎에 걸리는 힘이 커서, 깊이보다 무릎 정렬이 먼저예요.'
            : ' 동호인은 뒤꿈치 바깥쪽에 힘이 몰리기 쉬워서, 굴려서 멈추는 것만 바꿔도 발목이 덜 꺾입니다.')) +
        (skill.indexOf('헤어핀') >= 0 || skill.indexOf('드롭') >= 0
          ? ' 네트 앞 공은 런지로 멈춘 자리에서 맞히니, 멈추는 1초가 곧 샷의 정확도이기도 합니다.'
          : '');
    } else if (level === 'note') {
      reason = '오늘 메모에 ‘' + word + '’라고 적었어요. ' + base +
        ' 오늘은 보폭 → 무릎 정렬 → 발바닥 순서, 이 세 가지만 세어 보세요.';
    } else if (level === 'pain') {
      reason = '오늘 ' + hotToday.join('·') + '을 아픈 부위로 남겼어요. ' + PAIN_RULE.stop + ' ' + base +
        ' 통증이 ' + LUNGE_BRAKE.painSafeMax + '/10 이하로 내려온 뒤에 아래 낮춘 동작부터 넣으세요.';
    } else if (level === 'past') {
      reason = painRecentLine(hot, ctx.painLast && ctx.painLast[hot[0]]) + ' ' + base +
        ' 오늘 그 부위가 ' + LUNGE_BRAKE.painSafeMax + '/10 이하로 괜찮다면 보폭 ' + LUNGE_BRAKE.guardStridePct + '%로 확인하세요.';
    } else {
      reason = '오늘 ' + (hardDay ? '강도 ' + intensity + '로' : minutes + '분 하면서') + ' ' + streak + '일 연속으로 다리에 부하가 쌓였어요. ' + base +
        ' 지친 끝에는 착지가 무거워져 뒤꿈치부터 박히기 쉬우니, 마지막 세트일수록 순서를 세세요.';
    }

    var advice = guarded
      ? '보폭 ' + LUNGE_BRAKE.guardStridePct + '% + 뒤꿈치 롤링 1초 + 2단 복귀로 낮춰서 — 통증 ' +
        LUNGE_BRAKE.painSafeMax + '/10 이하에서만. ' + drills[0].name + ' ' + drills[0].sets + '부터.'
      : '뒤꿈치 바깥 → 앞꿈치 안쪽으로 1초 굴려 멈추고, 반보 물러나 2단 복귀. 무릎은 발끝 방향 그대로. ' +
        second.name + ' ' + second.sets + '부터.';

    var brief = guarded
      ? '런지 착지 — 오늘은 보폭 ' + LUNGE_BRAKE.guardStridePct + '%·뒤꿈치 롤링·2단 복귀로 낮춰서, 통증 ' +
        LUNGE_BRAKE.painSafeMax + '/10 이하에서만.'
      : '런지 착지 — 보폭은 무릎 아래까지, 뒤꿈치 바깥 → 앞꿈치 안쪽 1초 굴림, 멈춘 뒤 반보 물러나 2단 복귀.';

    var guardLine = '';
    if (guarded) {
      guardLine = hot.length
        ? (hotToday.length ? '오늘 ' : '최근 일지에서 ') + hot.join('·') + '을 아픈 부위로 남겼어요. ' + PAIN_RULE.stop +
          ' 통증이 ' + LUNGE_BRAKE.painSafeMax + '/10 이하로 내려오면 아래 보폭 ' + LUNGE_BRAKE.guardStridePct + '% 동작부터 다시 넣으세요.'
        : (hardDay ? '강도 ' + intensity : minutes + '분') + ' · ' + streak + '일 연속으로 다리에 부하가 쌓였어요. ' +
          '오늘은 보폭 ' + LUNGE_BRAKE.guardStridePct + '%·뒤꿈치 롤링·2단 복귀로 낮춰, 무릎과 발목에 오는 힘을 나눠 받으세요.';
    }

    return {
      on: true,
      level: level,
      title: LUNGE_BRAKE.title,
      label: LUNGE_BRAKE.label,
      minutes: LUNGE_BRAKE.minutes,
      tier: tier,
      tierLabel: t.label,
      guarded: guarded,
      paused: !!ctx.pause,
      why: why,
      cue: cue,
      drills: drills,
      reason: reason,
      advice: advice,
      brief: brief,
      short: brief,
      /* 통증·피로로 낮춘 날은 급수별 안내문(정상 보폭 드릴)을 쓰지 않습니다 — 보폭 70% 안내와 부딪치지 않게 */
      line: guarded ? '' : t.line,
      guardLine: guardLine,
      /* 맞춤처방(회복)에 한 줄로 들어가는 문장 */
      rehabLine: guarded
        ? '전위 런지 — 보폭 ' + LUNGE_BRAKE.guardStridePct + '%·뒤꿈치 롤링·2단 복귀(8회 × 2세트).'
        : '전위 런지 — 뒤꿈치 바깥→앞꿈치 안쪽 ' + LUNGE_BRAKE.holdSec + '초 굴림 + 2단 복귀(' + second.sets + ').',
      note: '런지 하지 부하 연구는 대부분 실험실에서 3D 동작분석·힘판으로 잰 값이에요. ' +
        '자세를 바꾸면 관절에 걸리는 힘이 줄어드는 것까지 확인됐고, 부상이 실제로 그만큼 줄어드는지는 더 확인이 필요합니다. ' +
        '무릎·발목이 붓거나 3일 넘게 아프면 진료를 먼저 받으세요.',
      source: LUNGE_BRAKE.source,
      sourceShort: LUNGE_BRAKE.sourceShort,
      stats: LUNGE_BRAKE_STATS
    };
  }

  /* ---------- 랠리-휴식 1:2 인터벌 페이스 (bm-v1.194.0) ----------
   * [FAUDE07] Faude O., Meyer T., Rosenberger F., Fries M., Huber G., Kindermann W. (2007),
   *   "Physiological characteristics of badminton match play", Eur J Appl Physiol 100:479-485
   *   (DOI: 10.1007/s00421-007-0441-8) — 국제랭킹 12명(여 8·남 4), 모의 단식 2×15분, 630랠리.
   *   · 랠리 5.5±4.4초 · 휴식 11.4±6.0초(≈1:2) · 랠리당 5.1±3.9구
   *   · VO2 39.6±5.7 mL/kg/min(73.3% VO2peak) · HR 169±9(89.0% HRpeak) · 혈중젖산 1.9±0.7 mmol/L
   *   · 개인별 95% CI: VO2 45.7~100.9% VO2peak · HR 78.3~99.8% HRpeak → 변동 폭이 커서
   *     유산소 체력이 랠리 사이 회복을 좌우한다고 저자들이 짚습니다.
   * [GREEN23] Green R., West A.T., Willems M.E.T. (2023), "Notational Analysis and Physiological and
   *   Metabolic Responses of Male Junior Badminton Match Play", Sports (Basel) 11(2):35
   *   (DOI: 10.3390/sports11020035) — 남자 주니어 10명(14.0±1.2세), 2×12분, 427포인트.
   *   · 랠리 5.7±3.7초 · 휴식 11.2±5.9초 · work density 0.50±0.21(1:2) · EPT 32.3±8.4%
   *   · 랠리당 5.6±3.6구 · 초당 1.04±0.29구 · HR 151±12(82% HRmax) · VO2 39.2±3.9(62% VO2max)
   *   · 2세트 랠리 5.3→6.1초, work density 0.48→0.53 (p<0.001) → 2세트부터 랠리가 약 15% 길어짐
   *   · 주니어는 실전보다 긴 랠리를 훈련에 넣어야 일관성이 는다고 제언.
   * [EDEL24] Edel A., Vuong J-L., Kaufmann S., Hoos O., Wiewelhove T., Ferrauti A. (2024),
   *   "Metabolic profile in elite badminton match play and training drills", Eur J Sport Sci 24(11):1639-1652
   *   (DOI: 10.1002/ejsc.12196 · PMC11534631) — 엘리트 16명(남 11·여 5), 훈련 경기 2세트(세트 사이 5분).
   *   · 경기: 랠리 6.9±0.9초 · 휴식 12.4±1.8초(1:2) · 84.3±13.8랠리 · 실제 랠리 시간 10.3±0.9분
   *   · 에너지 56.9±8.6% 산화 · 42.7±8.7% 인산(PCr) · 0.4±0.6% 젖산 → 무산소젖산은 거의 없음
   *   · 멀티피딩 1:1 비교: 10초(47.3/51.1/1.6%) · 30초(56.5/42.2/2.1%) · 50초(57.3/31.2/11.6%)
   *     → 간격이 길수록 젖산 의존↑·인산↓, 10초가 경기 랠리 길이에 가장 가까움.
   * [EDEL23] Edel A., Weis J-L., Ferrauti A., Wiewelhove T. (2023), "Training drills in high performance
   *   badminton—effects of interval duration on internal and external loads", Front Physiol 14:1189688
   *   (DOI: 10.3389/fphys.2023.1189688) — 국제급 19명, 멀티피딩 1:1 · 실제 600초.
   *   · 혈중젖산 T10 3.6±2.0 · T30 5.6±3.0 · T50 7.3±2.3 mmol/L · RER 0.90/0.93/0.96
   *   · 달린 거리·평균 속도 76±17 > 70±13 > 65±11 m/min (T10 > T30 > T50)
   *   · 스트로크 정확도는 차이 없음(22/24/23%) — 30초 넘는 간격은 외부 부하·기술을 떨어뜨릴 수 있음.
   * [GOMEZ20] Gómez M-A., Leicht A.S., Rivas F., Furley P. (2020), "Long rallies and next rally performances
   *   in elite men's and women's badminton", PLoS ONE 15(3):e0229604 (DOI: 10.1371/journal.pone.0229604) —
   *   2015 슈퍼시리즈·세계선수권 남 60경기(4,475랠리)·여 60경기(4,490랠리).
   *   · 긴 랠리 = 남 13~79초(14~72구, 전체의 19.4%) · 여 11~56초(11~52구, 16.5%)
   *   · 긴 랠리 바로 다음 랠리는 구수·시간·밀도가 모두 낮았음(p<0.05) → 회복이 다음 랠리 질을 좌우.
   * [PHOM15] Phomsoupha & Laffaye, Sports Med 45(4):473-495, 2015 — 랠리 약 7초·휴식 약 15초(1:2),
   *   실제 경기시간 약 31%.
   *
   * 코트 처방: 실전 5~7초 랠리·11~12초 휴식(1:2)을 기준으로 훈련은 랠리 10초·휴식 20초(1:2) ×
   * 급수별 세트, 세트 사이 5분. 컨디션 낮음·고부하 날은 세트 수를 줄이고 휴식을 20~30초로 늘립니다(guarded).
   * 단식·복식 기준값은 기존 LOAD_GUIDE 와 같은 숫자를 씁니다(LOAD_STATS·Faude·Green·Edel·Hoffmann 공유).
   * 같은 입력이면 항상 같은 결과(순수 함수). */
  var INTERVAL_PACE = {
    title: '랠리-휴식 1:2 인터벌 페이스',
    label: '인터벌 회복 · 약 12분',
    minutes: 12,
    workSec: 10, restSec: 20,          /* 훈련 처방 10초 / 20초 = 1:2 */
    restGuardSec: 30, guardSets: '1~2세트', setRestMin: 5,
    matchRallySec: 6.9, matchRestSec: 12.4, workDensity: 0.50, eptPct: 32.3,
    oxidativePct: 56.9, phosphagenPct: 42.7, glycolyticPct: 0.4,
    shortLa: 3.6, longLa: 7.3,
    secondGameFrom: 5.3, secondGameTo: 6.1, secondGamePct: 15,
    longRallyMen: [13, 79], longRallySharePct: 19.4,
    lowCond: 4, hardIntensity: 8, longMinutes: 90, streakDays: 5,
    /* 메모에서 '체력·숨·지구력' 신호로 읽는 말 — '랠리' 같은 흔한 말은 넣지 않습니다 */
    noteWords: ['체력', '숨이', '숨차', '숨 차', '숨참', '숨 참', '지구력', '인터벌', '힘들', '지침', '지쳤', '숨을'],
    source: 'Faude et al., Eur J Appl Physiol 100:479-485, 2007 (DOI 10.1007/s00421-007-0441-8) · ' +
      'Green, West & Willems, Sports (Basel) 11(2):35, 2023 (DOI 10.3390/sports11020035) · ' +
      'Edel et al., Eur J Sport Sci 24(11):1639-1652, 2024 (DOI 10.1002/ejsc.12196) · ' +
      'Edel et al., Front Physiol 14:1189688, 2023 (DOI 10.3389/fphys.2023.1189688) · ' +
      'Gómez et al., PLoS ONE 15(3):e0229604, 2020 (DOI 10.1371/journal.pone.0229604)',
    sourceShort: '참고 논문 · Faude 2007 Eur J Appl Physiol (랠리 5.5초·휴식 11.4초) · ' +
      'Green 2023 Sports (1:2 · 2세트 +15%) · Edel 2024 Eur J Sport Sci (산화 56.9%·인산 42.7%·젖산 0.4%) · ' +
      'Gómez 2020 PLoS ONE (긴 랠리 다음 랠리 밀도↓)',
    tiers: {
      low: {
        label: '초심·D조',
        line: '초심·D조는 10초 랠리·20초 휴식 8회씩 두 세트부터 — 휴식 20초에 앉지 말고 서서 걷는 것부터 익혀요.',
        drills: [
          {
            name: '하프코트 10초 랠리 · 20초 휴식', sets: '8회 × 2세트',
            how: '파트너와 하프코트에서 클리어·드라이브만 10초 동안 끊기지 않게 주고받고, 신호에 맞춰 딱 멈춰 20초를 쉽니다. 휴식 20초는 앉지 말고 제자리에서 천천히 걷고, 세트 사이는 5분.'
          },
          {
            name: '전후 코너 10초 · 20초 휴식', sets: '8회 × 2세트',
            how: '파트너가 10초 동안 앞뒤로 번갈아 토스하면 받고, 20초 쉬는 동안 다음 랠리 방향 하나만 정합니다. 10초를 채우기 전에 공이 끊기면 그 랠리는 세지 않고 다시 시작하세요.'
          }
        ]
      },
      mid: {
        label: 'C·B·A조·동호인',
        line: 'C·B·A조·동호인은 10초 랠리·20초 휴식 10회씩 세 세트 — 3세트째는 랠리 수만 8회로 줄이고 휴식은 그대로 둬요.',
        drills: [
          {
            name: '멀티피딩 10초 랠리 · 20초 휴식', sets: '10회 × 3세트',
            how: '코치가 10초 동안 무작위로 계속 토스(멀티피딩)하고 정확히 10초에 멈춥니다. 휴식 20초, 세트 사이 5분. 50초처럼 길게 몰아 치지 말고 10초 안에 다음 공 준비 자세로 돌아오는 것만 봅니다.'
          },
          {
            name: '2세트째 10초 유지', sets: '10회 × 2세트',
            how: '2세트부터는 랠리가 15% 길어지기 쉬워요(5.3→6.1초). 2세트째도 10초를 지키되 힘은 60~70%만 쓰고 공을 깊게 길게 넘겨 랠리 길이부터 지키세요.'
          },
          {
            name: '긴 랠리 다음 3구', sets: '10회 × 2세트',
            how: '13초 넘는 긴 랠리를 한 번 넣은 뒤, 바로 다음 랠리 첫 3구는 낮고 깊게 올려 실수 없이 넘기고 4구째부터 코스 하나만 노려 공격합니다. 긴 랠리 뒤 다음 랠리는 짧아지고 밀도가 떨어져요.'
          }
        ]
      },
      high: {
        label: '선수부·자강',
        line: '선수부·자강은 10초 랠리·20초 휴식 12회씩 세 세트 — 3세트째는 8회로 줄이되 10초·20초·세트 사이 5분은 그대로 지켜요.',
        drills: [
          {
            name: '4코너 멀티피딩 10초 · 20초', sets: '12회 × 3세트',
            how: '10초 동안 전후좌우 무작위 토스(4코너 멀티피딩)를 정확히 10초에 멈춥니다. 휴식 20초 동안 서서 호흡을 고르고, 세트 사이 5분은 줄이지 않습니다. 3세트째는 8회로 줄여도 10초·20초 비율은 유지하세요.'
          },
          {
            name: '10초 랠리 · 1:2 3세트', sets: '10회 × 3세트',
            how: '1세트 12회 → 2세트 10회 → 3세트 8회로 랠리 수만 줄입니다. 지쳐서 랠리를 30초 넘게 길게 끌지 말고, 매 세트 같은 10초 랠리·20초 휴식·5분 세트 휴식을 지키는지 확인하세요.'
          },
          {
            name: '긴 랠리 시나리오 — 13초 뒤 수비 전환', sets: '6회 × 2세트',
            how: '13초 넘게 이어지는 랠리 뒤 다음 랠리는 첫 2~3구를 낮은 수비로 버티고, 공이 올라오면 한 번만 스매시합니다. 긴 랠리(전체의 19.4%) 다음 랠리는 구수와 밀도가 떨어지니 실수부터 줄이는 연습이에요.'
          }
        ]
      }
    }
  };
  var INTERVAL_PACE_STATS = {
    minutes: INTERVAL_PACE.minutes,
    workSec: INTERVAL_PACE.workSec, restSec: INTERVAL_PACE.restSec,
    restGuardSec: INTERVAL_PACE.restGuardSec, setRestMin: INTERVAL_PACE.setRestMin,
    matchRallySec: INTERVAL_PACE.matchRallySec, matchRestSec: INTERVAL_PACE.matchRestSec,
    workDensity: INTERVAL_PACE.workDensity, eptPct: INTERVAL_PACE.eptPct,
    oxidativePct: INTERVAL_PACE.oxidativePct, phosphagenPct: INTERVAL_PACE.phosphagenPct,
    glycolyticPct: INTERVAL_PACE.glycolyticPct,
    shortLa: INTERVAL_PACE.shortLa, longLa: INTERVAL_PACE.longLa,
    secondGameFrom: INTERVAL_PACE.secondGameFrom, secondGameTo: INTERVAL_PACE.secondGameTo,
    secondGamePct: INTERVAL_PACE.secondGamePct,
    longRallyMen: INTERVAL_PACE.longRallyMen, longRallySharePct: INTERVAL_PACE.longRallySharePct,
    lowCond: INTERVAL_PACE.lowCond, hardIntensity: INTERVAL_PACE.hardIntensity,
    longMinutes: INTERVAL_PACE.longMinutes, streakDays: INTERVAL_PACE.streakDays,
    tiers: 3
  };
  /* 급수 → 인터벌 단계 (low 초심·D조 / mid C·B·A조·동호인 / high 선수부·자강) */
  function intervalTierOf(level) {
    var tier = GRADE_TIER[gradeOf(level)];
    if (tier == null || tier < 0) return 'mid';
    return tier <= 1 ? 'low' : (tier >= 5 ? 'high' : 'mid');
  }
  /* 컨디션 낮음·고부하 날에 낮추는 드릴 — 랠리 수 줄이고 휴식 늘리기 */
  INTERVAL_PACE.guardDrills = [
    {
      name: '10초 랠리 · 20~30초 휴식', sets: '8회 × 1세트',
      how: '랠리는 ' + INTERVAL_PACE.workSec + '초로 짧게, 휴식은 ' + INTERVAL_PACE.restSec + '~' + INTERVAL_PACE.restGuardSec +
        '초로 늘립니다. 숨이 1분 안에 돌아오는지 확인하고, 어지럽거나 가슴이 답답하면 그 자리에서 멈추세요.'
    },
    {
      name: '세트 사이 5분 · 호흡 회복 확인', sets: '1세트만',
      how: '오늘은 세트를 늘리지 말고 ' + INTERVAL_PACE.setRestMin + '분을 그대로 비웁니다. 쉬는 동안 서서 천천히 걷고, 다음 세트는 숨이 돌아온 뒤에요. 길게 몰아 치는 30~50초 인터벌은 젖산이 3.6에서 7.3까지 두 배 넘게 올라 오늘은 하지 않습니다.'
    }
  ];

  /* intervalGuide(ctx)
   *   ctx: { cond, intensity, minutes, note, level, discipline, streakDays, todayPains, pause }
   *   → { on, level:'cond'|'note'|'load', title, label, minutes, tier, tierLabel, guarded, paused,
   *       why[], cue[], drills[], reason, advice, brief, short, line, guardLine, rehabLine, note,
   *       source, sourceShort, stats }
   * 켜지는 조건: 컨디션 4 이하(cond) · 메모에 체력/숨/지구력/인터벌(note) ·
   *   강도 8+ 와 90분+ 또는 5일 연속 훈련이 겹친 날(load).
   * 컨디션 낮음·고부하 날은 세트를 줄이고 휴식을 20~30초로 늘립니다(guarded).
   * 오늘 하체 통증으로 드릴을 쉬는 날(ctx.pause)은 paused=true — 화면은 쉼 카드 한 장이 맡습니다. */
  function intervalGuide(ctx) {
    ctx = ctx || {};
    var cond = ctx.cond == null || ctx.cond === '' ? null : Number(ctx.cond);
    var intensity = ctx.intensity == null || ctx.intensity === '' ? null : Number(ctx.intensity);
    var minutes = ctx.minutes == null || ctx.minutes === '' ? null : Number(ctx.minutes);
    var streak = ctx.streakDays == null || ctx.streakDays === '' ? null : Number(ctx.streakDays);
    var noteText = String(ctx.note || '');
    var tier = intervalTierOf(ctx.level);
    var t = INTERVAL_PACE.tiers[tier];

    var word = '';
    for (var i = 0; i < INTERVAL_PACE.noteWords.length; i++) {
      if (noteText.indexOf(INTERVAL_PACE.noteWords[i]) >= 0) { word = INTERVAL_PACE.noteWords[i]; break; }
    }
    var lowCond = cond != null && cond <= INTERVAL_PACE.lowCond;
    var hardDay = intensity != null && intensity >= INTERVAL_PACE.hardIntensity;
    var longDay = minutes != null && minutes >= INTERVAL_PACE.longMinutes;
    var streakDay = streak != null && streak >= INTERVAL_PACE.streakDays;
    var loadOn = (hardDay && longDay) || (hardDay && streakDay) || (longDay && streakDay);
    var on = lowCond || !!word || loadOn;
    var level = lowCond ? 'cond' : (word ? 'note' : (loadOn ? 'load' : ''));
    var guarded = lowCond || loadOn;

    if (!on) {
      /* 꺼진 날은 화면에 아무 문장도 남기지 않습니다(기존 화면 그대로) */
      return {
        on: false, level: '', title: '', label: '', minutes: 0, tier: tier, tierLabel: t.label,
        guarded: false, paused: false, why: [], cue: [], drills: [], reason: '', advice: '',
        brief: '', short: '', line: '', guardLine: '', rehabLine: '', note: '',
        source: '', sourceShort: '', stats: INTERVAL_PACE_STATS
      };
    }

    var discKey = disciplineKey(ctx.discipline);
    /* 가드 날에는 휴식이 20~30초라 기준 줄도 같은 숫자로 맞춥니다 */
    var restLabel = guarded
      ? (INTERVAL_PACE.restSec + '~' + INTERVAL_PACE.restGuardSec + '초') : (INTERVAL_PACE.restSec + '초');
    var discLine = discKey === '단식'
      ? '단식은 실전 랠리 5.5~6.9초·휴식 11.4~12.4초(1:2) — 훈련은 10초 랠리·' + restLabel + ' 휴식으로 맞춥니다.'
      : (discKey === '여자복식'
        ? '여자복식은 랠리가 가장 길어요(약 10.1초) — 10초 랠리·' + restLabel + ' 휴식부터 12초·24초로 늘려 가세요.'
        : '복식은 실전 랠리 6~10초로 짧고 빠릅니다 — 10초 랠리·' + restLabel + ' 휴식으로 회복 비율부터 맞춥니다.');

    var why = [];
    if (lowCond) why.push('컨디션 ' + cond);
    if (word) why.push('메모 ‘' + word + '’');
    if (hardDay) why.push('강도 ' + intensity);
    if (longDay) why.push(minutes + '분');
    if (streakDay) why.push(streak + '일 연속');

    var cue = [
      '① 랠리 ' + INTERVAL_PACE.workSec + '초 · 휴식 ' + INTERVAL_PACE.restSec + '초 — 시계로 딱 재고, 휴식 ' + INTERVAL_PACE.restSec +
        '초는 앉지 말고 서서 걷기. 세트 사이는 ' + INTERVAL_PACE.setRestMin + '분을 비웁니다.',
      '② 랠리는 실전(5~7초)보다 3초쯤 길게 — 실전보다 조금 긴 10초 랠리로 쳐야 2세트·3세트 후반까지 일관성이 올라갑니다.',
      '③ 다음 세트는 랠리 수만 20% 줄이기 — 2세트째부터 랠리가 15% 길어지기 쉬워요(5.3→6.1초). 10초·20초와 세트 사이 ' +
        INTERVAL_PACE.setRestMin + '분은 그대로 두고 세트 안 랠리 수로 조절합니다.',
      '④ 긴 랠리가 나오면 다음 랠리 첫 2~3구는 깊게 길게 — 13초 넘는 긴 랠리 뒤 다음 랠리는 구수와 밀도가 떨어집니다(긴 랠리가 전체의 ' +
        INTERVAL_PACE.longRallySharePct + '%).'
    ];
    if (tier === 'low') {
      cue.push('⑤ 초심·D조는 8회 두 세트부터 — 10초를 채우기 전에 끊기면 그 랠리는 세지 말고 다시 시작하세요.');
    } else if (tier === 'mid') {
      cue.push('⑤ 동호인은 10회 세 세트 — 3세트째에 팔이 무거우면 랠리 수만 8회로 줄이고 10초·20초는 그대로 지키세요.');
    } else {
      cue.push('⑤ 선수부·자강은 12회 세 세트 — 3세트째는 8회로 줄여도 10초·20초·세트 사이 ' + INTERVAL_PACE.setRestMin + '분은 그대로.');
    }
    if (guarded) {
      cue.push('오늘은 랠리 ' + INTERVAL_PACE.workSec + '초·휴식 ' + INTERVAL_PACE.restSec + '~' + INTERVAL_PACE.restGuardSec +
        '초로 ' + INTERVAL_PACE.guardSets + '만 — 랠리 수보다 회복 시간을 먼저 지켜요.');
    }

    var drills = guarded ? INTERVAL_PACE.guardDrills.slice() : t.drills.slice();
    var second = drills[1] ? drills[1] : drills[0];

    var base = '실전 배드민턴은 랠리 5~7초 뒤 휴식 11~12초(1:2)가 반복되고, 그 사이 에너지는 산화(유산소) ' +
      INTERVAL_PACE.oxidativePct + '% · 인산(PCr) ' + INTERVAL_PACE.phosphagenPct + '%로 거의 다 쓰며 젖산 의존은 ' +
      INTERVAL_PACE.glycolyticPct + '%뿐이에요. 그래서 훈련도 랠리 ' + INTERVAL_PACE.workSec + '초·휴식 ' +
      INTERVAL_PACE.restSec + '초로 1:2를 맞춰야 실전과 같은 시스템을 씁니다.';

    var loadBits = [];
    if (hardDay) loadBits.push('강도 ' + intensity);
    if (longDay) loadBits.push(minutes + '분');
    if (streakDay) loadBits.push(streak + '일 연속');
    var loadText = loadBits.join(' · ');

    var reason = '';
    if (level === 'cond') {
      reason = '오늘 컨디션이 ' + cond + '까지 내려왔어요. ' + base +
        ' 오늘은 세트를 늘리지 말고 1세트만 — 랠리 ' + INTERVAL_PACE.workSec + '초·휴식 ' + INTERVAL_PACE.restSec + '~' +
        INTERVAL_PACE.restGuardSec + '초로 가고 세트 사이 ' + INTERVAL_PACE.setRestMin + '분은 줄이지 않아요.';
    } else if (level === 'note') {
      reason = '오늘 메모에 ‘' + word + '’라고 적었어요. ' + base +
        ' 오늘은 랠리 수를 늘리기보다 10초 랠리·20초 휴식 비율부터 다시 맞춰 보세요.';
    } else {
      reason = '오늘 ' + loadText + '으로 부하가 높은 날이에요. ' + base +
        ' 30초를 넘는 긴 인터벌은 젖산을 ' + INTERVAL_PACE.shortLa + '→' + INTERVAL_PACE.longLa +
        '까지 두 배 넘게 올려요 — 오늘은 10초 랠리로 짧게 끊고 세트 수만 줄이세요.';
    }

    var guardSets = level === 'cond' ? '1세트만' : (INTERVAL_PACE.guardSets + '만');
    var advice = guarded
      ? '랠리 ' + INTERVAL_PACE.workSec + '초 · 휴식 ' + INTERVAL_PACE.restSec + '~' + INTERVAL_PACE.restGuardSec + '초 · ' +
        guardSets + ', 세트 사이 ' + INTERVAL_PACE.setRestMin + '분. 오늘은 랠리 수보다 회복 시간을 먼저 지켜요.'
      : '랠리 ' + INTERVAL_PACE.workSec + '초 · 휴식 ' + INTERVAL_PACE.restSec + '초 · ' + t.drills[0].sets + ', 세트 사이 ' +
        INTERVAL_PACE.setRestMin + '분. 다음 세트는 랠리 수만 20% 줄이세요.';

    var brief = guarded
      ? '랠리-휴식 1:2 — 오늘은 랠리 ' + INTERVAL_PACE.workSec + '초·휴식 ' + INTERVAL_PACE.restSec + '~' +
        INTERVAL_PACE.restGuardSec + '초로 ' + guardSets + ', 세트 사이 ' + INTERVAL_PACE.setRestMin + '분.'
      : '랠리-휴식 1:2 — 랠리 ' + INTERVAL_PACE.workSec + '초 뒤 휴식 ' + INTERVAL_PACE.restSec + '초, 세트 사이 ' +
        INTERVAL_PACE.setRestMin + '분. 다음 세트는 랠리 수만 20% 줄이기.';

    var guardLine = '';
    if (guarded) {
      guardLine = level === 'cond'
        ? '오늘 컨디션 ' + cond + ' — 랠리 ' + INTERVAL_PACE.workSec + '초·휴식 ' + INTERVAL_PACE.restSec + '~' +
          INTERVAL_PACE.restGuardSec + '초로 1세트만 하고, 세트 사이 ' + INTERVAL_PACE.setRestMin +
          '분은 줄이지 않아요. 어지럽거나 1분 안에 숨이 안 돌아오면 그 자리에서 멈추세요.'
        : '오늘 ' + loadText + ' — 랠리 ' + INTERVAL_PACE.workSec + '초·휴식 ' + INTERVAL_PACE.restSec + '~' +
          INTERVAL_PACE.restGuardSec + '초로 ' + INTERVAL_PACE.guardSets + '만. 긴 간격(30초 넘게)은 젖산이 ' +
          INTERVAL_PACE.shortLa + '→' + INTERVAL_PACE.longLa + '까지 두 배 넘게 오르니 오늘은 짧게 끊으세요.';
    }

    return {
      on: true,
      level: level,
      title: INTERVAL_PACE.title,
      label: INTERVAL_PACE.label,
      minutes: INTERVAL_PACE.minutes,
      tier: tier,
      tierLabel: t.label,
      discipline: discKey,
      guarded: guarded,
      paused: !!ctx.pause,
      why: why,
      cue: cue,
      drills: drills,
      reason: reason,
      advice: advice,
      brief: brief,
      short: brief,
      line: guarded ? discLine : t.line + ' ' + discLine,
      guardLine: guardLine,
      rehabLine: guarded
        ? '랠리-휴식 1:2 — 랠리 ' + INTERVAL_PACE.workSec + '초·휴식 ' + INTERVAL_PACE.restSec + '~' + INTERVAL_PACE.restGuardSec +
          '초로 1세트만(세트 사이 ' + INTERVAL_PACE.setRestMin + '분).'
        : '랠리-휴식 1:2 — 랠리 ' + INTERVAL_PACE.workSec + '초 + 휴식 ' + INTERVAL_PACE.restSec + '초 × ' +
          (t.drills[0] && t.drills[0].sets ? t.drills[0].sets : '10회 × 3세트') + ' (세트 사이 ' + INTERVAL_PACE.setRestMin + '분).',
      note: '연구는 엘리트·주니어 선수의 모의 경기와 멀티피딩 훈련을 잰 값이에요. 1:2 비율은 경기 전체 평균이라 랠리마다 다르고, ' +
        '실제 훈련 효과는 개인 체력에 맞춰 조절하세요. 어지럽거나 가슴이 답답하거나 1분 안에 숨이 안 돌아오면 세트를 멈추세요.',
      source: INTERVAL_PACE.source,
      sourceShort: INTERVAL_PACE.sourceShort,
      stats: INTERVAL_PACE_STATS
    };
  }

  /* ---------- 복귀 위치 · 로테이션 — 단식 중앙 복귀 / 복식 전후↔좌우 전환 (bm-v1.197.0) ----------
   * 일지 데이터와 이어지는 지점:
   *   · 단식/복식 프로필 — 같은 '복귀'라도 단식은 한 곳(중앙), 복식은 두 사람의 구역과 전환 순간
   *   · 약점(풋워크·수비·드라이브·클리어·리시브) — 위치가 늦어서 생기는 기술들
   *   · 메모(복귀·센터·로테이션·전환·자리·빈 곳) — 그날 직접 적은 문제
   *   · 오늘 경기 2경기 이상 — 실제로 위치가 흔들린 날 / 연속 훈련·고강도 — 위치 연습을 줄일 날(guarded)
   *   · 오늘 하체 통증 — 카드 자체를 쉼(paused, pauseBlock 한 장이 안내)
   * 화면에는 구역 이름·전환 순간·드릴만 두고, m·각도는 stats와 근거 한 줄에만 둡니다. */
  var RECOVERY_ROTATION = {
    title: '복귀 위치 · 로테이션',
    minutes: 8,
    weakWords: ['풋워크', '수비', '드라이브', '클리어', '리시브'],
    noteWords: ['복귀', '리커버리', '센터', '중앙', '로테이션', '전환', '자리', '포지션', '빈 곳', '빈곳'],
    gamesMin: 2,
    hardIntensity: 8,
    longMinutes: 90,
    streakDays: 5,
    /* [SHIS26] 단식 히트맵 수치 — 화면에는 '약 1m·45°'만 */
    centerShiftM: 1,
    centerRotateDeg: 45,
    /* [XIE22] 복식 구역 이름 */
    zones: { front: '네트 구역', mid: '킬·드롭 구역', side: '좌·우 수비 구역' },
    tiers: {
      low: { label: '초심·D조' },
      mid: { label: 'C조·B조' },
      high: { label: 'A조·선수부·자강' }
    },
    drills: {
      '단식': [
        { name: '센터 복귀 6점 랠리',
          sets: { low: '6구 × 2세트', mid: '8구 × 3세트', high: '10구 × 3세트' },
          how: '코치가 4코너로 6구를 보내고, 매 타구 뒤 코트 중앙(서브선 뒤 한 뼘)으로 돌아와 스플릿 스텝을 밟습니다. 6구 중 몇 번 중앙에 서서 다음 공을 받았는지 세어 두세요.' },
        { name: '네트 → 뒤 코너 → 센터 3보',
          sets: { low: '6회 × 2세트', mid: '8회 × 3세트', high: '10회 × 3세트' },
          how: '네트 앞 헤어핀 뒤 곧바로 뒤 코너 클리어, 다시 센터. 앞뒤로 움직일 때 중앙을 지나가는 길을 몸에 익히는 드릴이에요.' },
        { name: '대각 뒤 코너 → 센터 1초 정지',
          sets: { low: '6회 × 2세트', mid: '8회 × 3세트', high: '10회 × 3세트' },
          how: '가장 먼 대각 뒤 코너까지 갔다 돌아와 센터에서 1초 멈춰 섭니다. 멈춰 설 때 중심이 무너지지 않아야 다음 공이 빨라져요.' }
      ],
      '복식': [
        { name: '들어올리면 좌우 — 전환',
          sets: { low: '6구 × 2세트', mid: '8구 × 3세트', high: '10구 × 3세트' },
          how: '리프트·클리어로 공을 띄우는 순간 파트너와 나란히(좌우) 서서 각자 반쪽을 맡습니다. 8구 중 몇 번 늦게 섰는지 세어 보세요.' },
        { name: '내려 치면 전후 — 전환',
          sets: { low: '6구 × 2세트', mid: '8구 × 3세트', high: '10구 × 3세트' },
          how: '스매시·드롭·푸시로 아래로 보낸 순간 한 명은 네트 구역, 한 명은 킬·드롭 구역으로 전후 대형. 전위는 공격 방향 쪽으로 붙습니다.' },
        { name: '직선 회전 — 빈 곳 메우기',
          sets: { low: '6회 × 2세트', mid: '8회 × 3세트', high: '10회 × 3세트' },
          how: '파트너가 뒤로 들어가면 나는 앞으로, 파트너가 옆으로 밀리면 나는 중앙 쪽으로. 둘 다 직선으로만 움직여 이동 거리를 줄이는 연습이에요.' }
      ]
    },
    guardDrills: {
      '단식': [
        { name: '센터 복귀 4점 · 짧게', sets: '4구 × 1세트',
          how: '코너를 4곳 중 두 곳만 써서 중앙 복귀만 확인합니다. 다리가 무거우면 이동 거리를 줄이고, 중앙에 서는 자리만 맞춰 보세요.' }
      ],
      '복식': [
        { name: '좌우 전환만 4구', sets: '4구 × 1세트',
          how: '들어올린 상황(좌우)만 4구 반복하고 세트는 늘리지 않습니다. 전후 전환은 몸이 가벼운 날 다시 넣으세요.' }
      ]
    }
  };
  var RECOVERY_ROTATION_STATS = {
    minutes: RECOVERY_ROTATION.minutes,
    gamesMin: RECOVERY_ROTATION.gamesMin,
    hardIntensity: RECOVERY_ROTATION.hardIntensity,
    longMinutes: RECOVERY_ROTATION.longMinutes,
    streakDays: RECOVERY_ROTATION.streakDays,
    centerShiftM: RECOVERY_ROTATION.centerShiftM,
    centerRotateDeg: RECOVERY_ROTATION.centerRotateDeg,
    tiers: 3
  };
  /* 급수 → 복귀·로테이션 단계 (low 초심·D조 / mid C·B조 / high A조·선수부·자강) */
  function rotationTierOf(level) {
    var tier = GRADE_TIER[gradeOf(level)];
    if (tier == null || tier < 0) return 'mid';
    return tier <= 1 ? 'low' : (tier >= 4 ? 'high' : 'mid');
  }

  /* recoveryRotationGuide(painList, weakSkills, ctx)
   *   ctx: { discipline, note, level, games, intensity, minutes, streakDays, todayPains, todayWeak, pause }
   *   → { on, level:'weak'|'note'|'match'|'load', mode:'단식'|'복식', today, title, label, minutes,
   *       tier, tierLabel, why[], cue[], drills[], reason, advice, brief, short, line, guardLine,
   *       rehabLine, note, source, sourceShort, stats }
   * 켜지는 조건: 약점(풋워크·수비·드라이브·클리어·리시브, weak) · 메모(복귀·센터·로테이션·전환, note) ·
   *   오늘 2경기 이상(match) · 강도 8+ 와 90분+ 또는 5일 연속(load, guarded).
   * 단식/복식은 프로필을 따르고, 혼합복식은 좌우(수비)·전후(공격) 이야기가 같은 복식으로 안내합니다. */
  function recoveryRotationGuide(painList, weakSkills, ctx) {
    ctx = ctx || {};
    var tier = rotationTierOf(ctx.level);
    var t = RECOVERY_ROTATION.tiers[tier];
    var mode = disciplineKey(ctx.discipline) === '단식' ? '단식' : '복식';
    var noteText = String(ctx.note || '');
    var games = ctx.games == null || ctx.games === '' ? null : Number(ctx.games);
    var intensity = ctx.intensity == null || ctx.intensity === '' ? null : Number(ctx.intensity);
    var minutes = ctx.minutes == null || ctx.minutes === '' ? null : Number(ctx.minutes);
    var streak = ctx.streakDays == null || ctx.streakDays === '' ? null : Number(ctx.streakDays);

    var word = '';
    for (var i = 0; i < RECOVERY_ROTATION.noteWords.length; i++) {
      if (noteText.indexOf(RECOVERY_ROTATION.noteWords[i]) >= 0) { word = RECOVERY_ROTATION.noteWords[i]; break; }
    }
    var weakHit = '';
    var pool = weakSkills || [];
    for (var w = 0; w < RECOVERY_ROTATION.weakWords.length; w++) {
      if (pool.indexOf(RECOVERY_ROTATION.weakWords[w]) >= 0) { weakHit = RECOVERY_ROTATION.weakWords[w]; break; }
    }
    /* 오늘 직접 고른 약점인지 — 지난 기록으로만 켜진 날은 진단 앞자리를 차지하지 않습니다 */
    var todayHit = '';
    var todayPool = ctx.todayWeak || [];
    for (var tw = 0; tw < RECOVERY_ROTATION.weakWords.length; tw++) {
      if (todayPool.indexOf(RECOVERY_ROTATION.weakWords[tw]) >= 0) { todayHit = RECOVERY_ROTATION.weakWords[tw]; break; }
    }
    var manyGames = games != null && games >= RECOVERY_ROTATION.gamesMin;
    var hardDay = intensity != null && intensity >= RECOVERY_ROTATION.hardIntensity;
    var longDay = minutes != null && minutes >= RECOVERY_ROTATION.longMinutes;
    var streakDay = streak != null && streak >= RECOVERY_ROTATION.streakDays;
    var loadOn = (hardDay && (longDay || streakDay)) || (streakDay && longDay);
    var on = !!weakHit || !!word || manyGames || loadOn;
    var level = weakHit ? 'weak' : (word ? 'note' : (manyGames ? 'match' : (loadOn ? 'load' : '')));
    var guarded = loadOn;

    if (!on) {
      return {
        on: false, level: '', mode: mode, today: false, title: '', label: '', minutes: 0, tier: tier, tierLabel: t.label,
        why: [], cue: [], drills: [], reason: '', advice: '', brief: '', short: '', line: '',
        guardLine: '', rehabLine: '', note: '', source: '', sourceShort: '', stats: RECOVERY_ROTATION_STATS
      };
    }

    var why = [];
    if (weakHit) why.push('약점 ' + weakHit);
    if (word) why.push('메모 ‘' + word + '’');
    if (manyGames) why.push('오늘 ' + games + '경기');
    if (hardDay) why.push('강도 ' + intensity);
    if (longDay) why.push(minutes + '분');
    if (streakDay) why.push(streak + '일 연속');

    var line = '';
    var cue = [];
    if (mode === '단식') {
      line = '단식은 타구 뒤 코트 중앙으로 돌아와 다음 공을 기다리는 게 기본이에요. 세계선수권 단식 영상에서 최상위 선수는 득점 랠리 내내 중앙을 중심으로 한 원형 분포를 지켰고, ' +
        '고교 선수는 분포가 중앙보다 약 ' + RECOVERY_ROTATION.centerShiftM + 'm 네트 쪽으로 치우치고 좌우로 ' +
        RECOVERY_ROTATION.centerRotateDeg + '° 기울어 있었습니다.';
      cue = [
        '① 타구 뒤 중앙 복귀 — 코트 중앙(서브선 뒤 한 뼘)으로 돌아와 스플릿 스텝. 앞에 서 있으면 뒤 코너까지 ' +
          RECOVERY_ROTATION.centerShiftM + 'm가 더 멀어집니다.',
        '② 앞으로 나가는 건 짧게, 뒤로 가는 건 길게 — 네트 앞은 한 걸음 반, 뒤 코너는 두 걸음 반으로 나눠 세어 보세요.',
        '③ 복귀할 때 뒤꿈치부터, 스플릿 스텝은 상대 타구에 맞춰 — 중앙에 서서도 발이 늦으면 같은 거리를 두 번 갑니다.',
        '④ 길어진 랠리일수록 중앙을 먼저 — 랠리 초반엔 속도 변화가 크고, 후반엔 평균 속도와 변동성이 함께 줄어요. ' +
          '힘든 랠리 뒤일수록 화려한 코너가 아니라 중앙 자리부터 지키세요.'
      ];
      if (tier === 'low') cue.push('⑤ 초심·D조는 4코너 대신 앞뒤 두 곳만 — 중앙으로 돌아오는 습관부터 만들어요.');
    } else {
      line = '복식은 공을 띄우면 좌우(수비), 아래로 치면 전후(공격)가 기본이에요. ' +
        '공격은 ' + RECOVERY_ROTATION.zones.front + '과 ' + RECOVERY_ROTATION.zones.mid + ', 수비는 ' +
        RECOVERY_ROTATION.zones.side + '으로 나뉘고, 두 구역 경계를 잇는 회전 경로로 오가며 직선으로 움직이는 게 핵심입니다.';
      cue = [
        '① 들어올린 순간 좌우로 — 리프트·클리어를 치는 그 순간 파트너와 나란히. 늦으면 그 반 박자에 코트가 열립니다.',
        '② 내려 친 순간 전후로 — 스매시·드롭·푸시를 넣으면 한 명은 ' + RECOVERY_ROTATION.zones.front +
          ', 한 명은 ' + RECOVERY_ROTATION.zones.mid + '. 전위는 공격 방향 쪽으로 붙어요.',
        '③ 전환은 직선으로 — 옆으로 돌아가지 말고 두 구역 경계를 가로질러 바로. 같은 상황에 이동 거리가 줄어요.',
        '④ 빈 곳은 파트너가 아니라 내가 먼저 — 파트너가 밀린 쪽의 반대편이 비면 내가 중앙으로 들어와 메웁니다.'
      ];
      if (tier === 'low') cue.push('⑤ 초심·D조는 들어올리기(좌우)만 먼저 — 전후 대형은 좌우가 익은 뒤에 넣어요.');
    }

    var drills = (guarded ? RECOVERY_ROTATION.guardDrills[mode] : RECOVERY_ROTATION.drills[mode]).map(function (d) {
      var sets = typeof d.sets === 'string' ? d.sets : (d.sets[tier] || d.sets.mid);
      return { name: d.name, sets: sets, how: d.how };
    });

    var trigger = '';
    if (level === 'weak') trigger = '오늘 약점으로 ‘' + weakHit + '’를 골랐어요. 약점이 위치에서 생기는 경우가 많아 복귀 자리부터 맞춥니다.';
    else if (level === 'note') trigger = '오늘 메모에 ‘' + word + '’라고 적었어요.';
    else if (level === 'match') trigger = '오늘 ' + games + '경기를 치렀어요. 경기가 여러 개인 날은 위치가 가장 먼저 흔들립니다.';
    else trigger = '오늘 ' + [hardDay ? '강도 ' + intensity : '', longDay ? minutes + '분' : '', streakDay ? streak + '일 연속' : '']
      .filter(Boolean).join(' · ') + '으로 다리에 부하가 쌓였어요.';

    var reason = trigger + ' ' + line;
    var guardLine = '';
    if (guarded) {
      guardLine = '오늘은 ' + (level === 'load'
        ? [hardDay ? '강도 ' + intensity : '', longDay ? minutes + '분' : '', streakDay ? streak + '일 연속' : ''].filter(Boolean).join(' · ')
        : '다리에 부하가 쌓인 날') + '이라 위치 연습을 짧게 줄입니다. 세트를 늘리지 말고, 중앙에 서는 자리만 확인하세요.';
    }
    var advice = guarded
      ? (mode === '단식'
        ? '센터 복귀 4~6구 1세트만 — 이동 거리를 줄이고 자리만 확인해요.'
        : '좌우 전환만 4구 1세트 — 전후 전환은 몸이 가벼운 날 다시 넣어요.')
      : (mode === '단식'
        ? '타구 뒤 중앙 복귀 — ' + drills[0].sets + '로 시작해 중앙에 선 횟수를 세어 보세요.'
        : '들어올리면 좌우 · 내려 치면 전후 — ' + drills[0].sets + '로 전환 순간만 확인해요.');
    var brief = mode === '단식'
      ? '복귀 위치 — 타구 뒤 센터 복귀(' + (guarded ? '짧게' : drills[0].sets) + '). 앞에 서면 뒤 코너가 ' +
        RECOVERY_ROTATION.centerShiftM + 'm 더 멀어져요.'
      : '로테이션 — 들어올리면 좌우, 내려 치면 전후(' + (guarded ? '짧게' : drills[0].sets) + '). 전환은 직선으로.';

    return {
      on: true,
      level: level,
      mode: mode,
      today: !!todayHit || !!word,
      title: RECOVERY_ROTATION.title,
      label: (mode === '단식' ? '단식 중앙 복귀' : '복식 전후·좌우 전환') + ' · 약 ' + RECOVERY_ROTATION.minutes + '분',
      minutes: RECOVERY_ROTATION.minutes,
      tier: tier,
      tierLabel: t.label,
      guarded: guarded,
      why: why,
      cue: cue,
      drills: drills,
      reason: reason,
      advice: advice,
      brief: brief,
      short: brief,
      line: line,
      guardLine: guardLine,
      rehabLine: mode === '단식'
        ? '복귀 위치 — 타구 뒤 센터로 돌아오기(스플릿 스텝)를 ' + (guarded ? '4구 1세트' : drills[0].sets) + '만 확인.'
        : '로테이션 — 들어올리면 좌우·내려 치면 전후, 전환은 직선으로(' + (guarded ? '4구 1세트' : drills[0].sets) + ').',
      note: '히트맵 연구는 세계선수권 단식 영상을 위치 좌표로 바꿔 시각화한 값이고, 존별 통계 검정은 하지 않았어요. ' +
        '복식 구역·회전 경로는 결승 경기 속도 값으로 푼 수치 모델이라 팀마다 조금씩 다를 수 있습니다. ' +
        '코트 크기·파트너 성향에 맞춰 자리를 조절하세요.',
      source: RECOVERY_ROTATION.source,
      sourceShort: RECOVERY_ROTATION.sourceShort,
      stats: RECOVERY_ROTATION_STATS
    };
  }
  RECOVERY_ROTATION.source = 'Shishido & Nishijima, Frontiers in Sports and Active Living, 2026 ' +
    '(DOI: 10.3389/fspor.2026.1753118) · Xie, Xie, Xia & Zhao, Scientific Programming 2022:6422442 ' +
    '(DOI: 10.1155/2022/6422442) · BWF Coach Education Level 1 Manual (Module 8 단식·복식 전술)';
  RECOVERY_ROTATION.sourceShort = '참고 논문 · Shishido 2026 Front Sports Act Living (단식 중앙 복귀) · ' +
    'Xie 2022 Scientific Programming (복식 구역·회전 경로)';

  /* ---------- 네트 헤어핀 · 그립 전환 — 힘 빼기·라켓 헤드·임팩트 순간 (bm-v1.197.0) ----------
   * 일지 데이터와 이어지는 지점:
   *   · 약점 '헤어핀' — 가장 자주 고르는 네트 기술
   *   · 메모(헤어핀·네트·그립·푸시·언더·라켓 헤드)
   *   · 손목·팔꿈치·어깨·손가락 통증 — 그립 힘을 더 빼고 개수를 줄입니다(guarded)
   * 화면에는 40%·0.06초·1.5m만 두고, N/cm²·p값은 stats와 근거 한 줄에만 둡니다. */
  var NET_GRIP = {
    title: '네트 헤어핀 · 그립 전환',
    minutes: 8,
    weakWords: ['헤어핀'],
    noteWords: ['헤어핀', '네트', '넷', '그립', '푸시', '언더', '라켓 헤드', '라켓헤드'],
    /* [ROSSI10] 네트 롤 83.8N / 스매시 209.0N = 약 40% */
    gripPct: 40,
    /* [LEE12] 임팩트 구간·셔틀 높이 */
    impactSec: 0.06,
    impactSecNovice: 0.17,
    contactM: 1.5,
    contactMNovice: 1.04,
    painAreas: ['손목', '팔꿈치', '어깨', '손가락'],
    tiers: {
      low: { label: '초심·D조' },
      mid: { label: 'C조·B조' },
      high: { label: 'A조·선수부·자강' }
    },
    drills: [
      { name: '라켓 헤드 세우고 제자리 헤어핀',
        sets: { low: '8개 × 2세트', mid: '10개 × 3세트', high: '12개 × 3세트' },
        how: '네트에서 30cm 앞에 서서 손목만으로 넘깁니다. 라켓 헤드를 셔틀 높이(약 1.5m)에서 세워 두고, 중지·약지로 위에서 아래로 눌러 넘기세요. 10개 중 몇 개가 네트 위로 낮게 넘어갔는지 세어 봅니다.' },
      { name: '그립 전환 리듬 — 포핸드 5 · 백핸드 5',
        sets: { low: '10개 × 2세트', mid: '10개 × 3세트', high: '12개 × 3세트' },
        how: '라켓을 잡은 채 포핸드(베이직)와 백핸드(엄지) 그립을 번갈아 바꿉니다. 공이 오기 전에 그립이 바뀌어 있어야 헤어핀이 뜨지 않아요.' },
      { name: '한 발 런지 헤어핀 — 뒤꿈치 소리',
        sets: { low: '8개 × 2세트', mid: '10개 × 3세트', high: '12개 × 3세트' },
        how: '앞발 뒤꿈치가 바닥에 닿는 소리와 함께 임팩트. 앞에서 기다리다 치면 라켓이 아래로 내려가 셔틀이 뜹니다.' }
    ],
    guardDrills: [
      { name: '그립 힘 빼기 — 짧은 푸시 5개', sets: '5개 × 2세트',
        how: '손목이 아픈 날은 헤어핀 대신 짧은 푸시만 5개씩. 그립은 스매시의 40%보다 더 가볍게 쥐고, 통증이 3/10을 넘으면 그 자리에서 멈추세요.' }
    ]
  };
  var NET_GRIP_STATS = {
    minutes: NET_GRIP.minutes,
    gripPct: NET_GRIP.gripPct,
    impactSec: NET_GRIP.impactSec,
    impactSecNovice: NET_GRIP.impactSecNovice,
    contactM: NET_GRIP.contactM,
    contactMNovice: NET_GRIP.contactMNovice,
    gripSmashN: 209.0, gripNetN: 83.8,
    middleN: 3.74, middleNoviceN: 0.43,
    ringN: 4.87, ringNoviceN: 2.75,
    tiers: 3
  };
  /* 급수 → 네트 그립 단계 (low 초심·D조 / mid C·B조 / high A조·선수부·자강) */
  function netGripTierOf(level) {
    var tier = GRADE_TIER[gradeOf(level)];
    if (tier == null || tier < 0) return 'mid';
    return tier <= 1 ? 'low' : (tier >= 4 ? 'high' : 'mid');
  }

  /* netGripGuide(painList, weakSkills, ctx)
   *   ctx: { note, level, todayPains, painLast }
   *   → { on, level:'weak'|'note', title, label, minutes, tier, tierLabel, guarded, why[], cue[],
   *       drills[], reason, advice, brief, short, line, guardLine, rehabLine, note, source, sourceShort, stats }
   * 켜지는 조건: 약점 '헤어핀'(weak) · 메모(헤어핀·네트·그립·푸시·언더, note).
   * 손목·팔꿈치·어깨·손가락 통증이 있으면 그립 힘을 더 빼고 개수를 줄입니다(guarded). */
  function netGripGuide(painList, weakSkills, ctx) {
    ctx = ctx || {};
    var tier = netGripTierOf(ctx.level);
    var t = NET_GRIP.tiers[tier];
    var noteText = String(ctx.note || '');
    var pains = U.uniq((painList || []).concat(ctx.todayPains || []));

    var word = '';
    for (var i = 0; i < NET_GRIP.noteWords.length; i++) {
      if (noteText.indexOf(NET_GRIP.noteWords[i]) >= 0) { word = NET_GRIP.noteWords[i]; break; }
    }
    var weakHit = '';
    (weakSkills || []).forEach(function (s) {
      if (!weakHit && NET_GRIP.weakWords.indexOf(String(s)) >= 0) weakHit = String(s);
    });
    var on = !!weakHit || !!word;
    var level = weakHit ? 'weak' : (word ? 'note' : '');
    var painHit = '';
    NET_GRIP.painAreas.forEach(function (a) { if (!painHit && pains.indexOf(a) >= 0) painHit = a; });
    var guarded = !!painHit;

    if (!on) {
      return {
        on: false, level: '', title: '', label: '', minutes: 0, tier: tier, tierLabel: t.label, guarded: false,
        why: [], cue: [], drills: [], reason: '', advice: '', brief: '', short: '', line: '',
        guardLine: '', rehabLine: '', note: '', source: '', sourceShort: '', stats: NET_GRIP_STATS
      };
    }

    var why = [];
    if (weakHit) why.push('약점 ' + weakHit);
    if (word) why.push('메모 ‘' + word + '’');
    if (guarded) why.push(painHit + ' 통증');

    var line = '헤어핀은 힘으로 치는 샷이 아니에요. 네트 롤 그립 힘은 스매시의 약 ' + NET_GRIP.gripPct +
      '%였고, 엘리트는 임팩트를 뒤꿈치가 닿는 순간(' + NET_GRIP.impactSec + '초)에 끝내며 셔틀을 ' +
      NET_GRIP.contactM + 'm 높이(네트 테이프 근처)에서 잡았습니다. 동호인은 ' + NET_GRIP.impactSecNovice +
      '초·' + NET_GRIP.contactMNovice + 'm로 라켓이 아래로 내려가 셔틀이 뜨고요.';
    var cue = [
      '① 그립은 스매시의 ' + NET_GRIP.gripPct + '%만 — 손가락은 라켓을 떠받치기만 하고, 손목이 움직일 공간을 남깁니다.',
      '② 포핸드는 베이직 그립, 백핸드는 엄지(썸) 그립 — 네트 앞에서 그립을 바꾸는 시간이 반 박자 늦으면 헤어핀이 뜹니다.',
      '③ 임팩트는 뒤꿈치가 닿는 순간(' + NET_GRIP.impactSec + '초) — 앞에서 기다리다 치면 ' + NET_GRIP.impactSecNovice + '초가 되어 라켓이 아래로 내려갑니다.',
      '④ 라켓 헤드는 셔틀 높이(' + NET_GRIP.contactM + 'm)에서 세워 두고, 중지·약지로 위에서 아래로 눌러 넘기기 — 검지 중절골은 축입니다.'
    ];
    if (guarded) {
      cue.push('오늘은 ' + painHit + '이 아프니 그립을 더 가볍게(절반) 잡고 개수만 채우지 말고, 통증이 3/10을 넘으면 멈추세요.');
    }

    var drills = (guarded ? NET_GRIP.guardDrills : NET_GRIP.drills).map(function (d) {
      var sets = typeof d.sets === 'string' ? d.sets : (d.sets[tier] || d.sets.mid);
      return { name: d.name, sets: sets, how: d.how };
    });

    var trigger = level === 'weak'
      ? '오늘 약점으로 ‘' + weakHit + '’를 골랐어요.'
      : '오늘 메모에 ‘' + word + '’라고 적었어요.';
    var reason = trigger + ' ' + line;
    var guardLine = guarded
      ? painHit + ' 통증이 있어 오늘은 그립 힘을 절반으로 줄이고, 헤어핀 대신 짧은 푸시로 감각만 확인합니다.' : '';
    var advice = guarded
      ? '짧은 푸시 5개 × 2세트 — 그립 힘은 절반, 손목 통증 3/10 넘으면 멈추기.'
      : '라켓 헤드 세우고 ' + drills[0].sets + ' — 그립은 스매시의 ' + NET_GRIP.gripPct + '%만.';
    var brief = '네트 헤어핀 — 그립 힘 ' + NET_GRIP.gripPct + '% · 뒤꿈치 닿는 순간 임팩트 · 라켓 헤드는 셔틀 높이(' +
      NET_GRIP.contactM + 'm)에서.';

    return {
      on: true,
      level: level,
      title: NET_GRIP.title,
      label: '헤어핀 그립·라켓 헤드 · 약 ' + NET_GRIP.minutes + '분',
      minutes: NET_GRIP.minutes,
      tier: tier,
      tierLabel: t.label,
      guarded: guarded,
      why: why,
      cue: cue,
      drills: drills,
      reason: reason,
      advice: advice,
      brief: brief,
      short: brief,
      line: line,
      guardLine: guardLine,
      rehabLine: '네트 헤어핀 — 그립 힘을 스매시의 ' + NET_GRIP.gripPct + '%로 빼고, 라켓 헤드를 셔틀 높이에서 세우기(' +
        drills[0].sets + ').',
      note: '논문은 라켓만 들고 정해진 자리에서 포핸드 헤어핀을 한 실험이라, 실제 경기의 방향·속도·백핸드는 값이 다를 수 있어요. ' +
        '백핸드는 엄지 그립으로 같은 원리(힘 빼기·라켓 헤드 세우기)만 가져옵니다.',
      source: NET_GRIP.source,
      sourceShort: NET_GRIP.sourceShort,
      stats: NET_GRIP_STATS
    };
  }
  NET_GRIP.source = 'Lee, Chae & Jung, Korean Journal of Sport Biomechanics 22(4):387-394, 2012 ' +
    '(DOI: 10.5103/KJSB.2012.22.4.387) · Rossi et al., Procedia Engineering (ISB 2010), 2010 ' +
    '(DOI: 10.1016/j.proeng.2010.04.185) · BWF Coach Education Level 1 Manual (기본 그립·네트 플레이)';
  NET_GRIP.sourceShort = '참고 논문 · 이행섭 2012 한국운동역학회지 (헤어핀 임팩트·손가락 압력) · ' +
    'Rossi 2010 Procedia Engineering (네트 샷 그립 힘) · BWF 코치 교재 L1';

  /* ---------- 드라이브 · 백핸드 전환 — 팔뚝 회전(회내→회외)과 분절 순서 (bm-v1.200.0) ----------
   * [PHOM20P] Phomsoupha, Jeuvrey & Laffaye, Human Sport Medicine 20(2):99-107, 2020
   *   (DOI: 10.14529/hsm200212) — 숙련 8명·초심 14명, Vicon V8i 250Hz.
   *   전완 회내가 팔꿈치 펴기만 쓰는 것보다 라켓 헤드 속도 +16%, 가속도 +8%, 끝점 최대 각속도 +70%
   *   (회내 2,430°/s vs 팔꿈치 펴기 912.3°/s). → 백핸드는 반대 순서(회내=예비 스트레치 → 회외=임팩트)로
   *   풀며 가속한다는 코칭 원리로 적용합니다. 논문은 포핸드 회내 비교 실험이라 백핸드 회외 순서는
   *   코칭 적용임을 note에 밝힙니다.
   * [WEI09] Wei (2009), 한국운동역학회지 19(1):77 (DOI: 10.5103/kjsb.2009.19.1.077) —
   *   드라이브는 어깨→팔꿈치→손목(근위→원위) 분절 순서로 힘이 전달되고, 임팩트 뒤 팔로우스루가
   *   자세 안정과 관절 상해 예방에 필요합니다.
   * [LEE20] 이건희·임비오, 대한스포츠의학회지 38(1):37, 2020 (DOI: 10.5763/kjsm.2020.38.1.37) —
   *   백핸드 푸시·드라이브·언더클리어가 하이클리어·스매시보다 전완 근활성도(위팔노근·긴노쪽손목폄근)
   *   부하가 낮아 단계적 습득의 첫 단계로 적합합니다.
   * 발동: 약점·메모·완료훈련에 드라이브·백핸드·푸시·전환·그립·평타 또는 주력종목 복식/혼복 +
   *       컨디션·강도 기록.
   * 가드: 컨디션 4 이하 또는 팔꿈치·손목·어깨 통증 → 세트 수·속도(60%) 하향.
   * 같은 입력이면 항상 같은 결과(순수 함수). */
  var DRIVE_BACKHAND = {
    title: '드라이브 · 백핸드 전환',
    minutes: 9,
    weakWords: ['드라이브', '백핸드', '푸시', '전환', '그립', '평타'],
    noteWords: ['드라이브', '백핸드', '푸시', '전환', '그립', '평타'],
    doneWords: ['드라이브', '백핸드', '푸시', '전환', '그립', '평타'],
    doublesWords: ['복식', '혼복', '혼합'],
    painAreas: ['팔꿈치', '손목', '어깨'],
    condGuardMax: 4,
    guardSpeedPct: 60,
    followSec: 0.3,
    headPct: 16,
    angularPct: 70,
    /* [PHOM20P] 원문 수치 — 화면 본문에는 +16%·+70%만, 나머지는 stats */
    pronationAngular: 2430,
    extensionAngular: 912.3,
    tiers: {
      low: {
        label: '초심·D조',
        sets: '6구 × 2세트',
        line: '초심·D조는 팔꿈치 힘을 빼고 백핸드 엄지 그립 전환 + 짧은 푸시·드라이브 — 6구 × 2세트, 팔로우스루 0.3초 유지.',
        drills: [
          { name: '백핸드 엄지 그립 전환', sets: '10회 × 2세트',
            how: '공 없이 라켓을 잡은 채 포핸드 그립 ↔ 백핸드 엄지 그립을 번갈아 10번 바꿉니다. 그다음 가슴 높이로 오는 공을 엄지 그립으로 짧은 푸시·드라이브로 6구 — 팔꿈치는 힘을 빼고 어깨 앞에서만 보내세요.' },
          { name: '짧은 푸시·드라이브', sets: '6구 × 2세트',
            how: '파트너가 가슴 높이로 던져 주는 공을 짧게 밀어 드라이브로 보냅니다. 맞힌 뒤 라켓을 바로 내리지 말고 0.3초 동안 방향을 유지 — 팔로우스루가 있어야 자세가 안정됩니다.' }
        ]
      },
      mid: {
        label: 'C조·B조',
        sets: '8구 × 3세트',
        line: 'C조·B조는 어깨 → 팔꿈치 → 손목 분절 순서 + 회내 → 회외 반구 콤보 — 8구 × 3세트.',
        drills: [
          { name: '어깨 → 팔꿈치 → 손목 드라이브', sets: '8구 × 3세트',
            how: '파트너와 드라이브를 주고받습니다. 공이 오기 전에 어깨를 살짝 돌려 두고, 어깨 → 팔꿈치 → 손목 순서로 힘이 넘어가듯 치세요. 팔꿈치를 먼저 당기고 손목은 마지막 — 팔로우스루는 0.3초 유지.' },
          { name: '회내 → 회외 반구 콤보', sets: '8구 × 3세트',
            how: '포핸드 드라이브(회내 — 팔뚝을 안쪽으로 돌리기)와 백핸드 드라이브(회외 — 팔뚝을 바깥으로 풀기)를 번갈아 8구. 백핸드는 회내로 미리 감아 준비(예비 스트레치)했다가 임팩트에서 회외로 풀어 가속합니다.' }
        ]
      },
      high: {
        label: 'A조 이상',
        sets: '10구 × 3세트',
        line: 'A조 이상은 좌우 랜덤 드라이브 → 전위 푸시 전환 — 10구 × 3세트.',
        drills: [
          { name: '좌우 랜덤 드라이브 → 전위 푸시', sets: '10구 × 3세트',
            how: '파트너가 좌우로 번갈아 드라이브를 보냅니다. 받아서 드라이브로 되보낸 뒤, 짧게 떨어진 공은 바로 전위 푸시로 전환하세요. 10구 중 몇 번을 끊김 없이 이었는지 셉니다.' },
          { name: '드라이브 싸움 → 백핸드 전환', sets: '10구 × 3세트',
            how: '복식 전위에서 빠른 드라이브를 주고받다가, 공이 몸쪽·왼쪽으로 오면 백핸드 엄지 그립으로 바로 바꿔 드라이브합니다. 그립 전환 속도와 팔로우스루 0.3초 유지가 목표입니다.' }
        ]
      }
    },
    guardDrills: [
      { name: '가벼운 푸시·드라이브 (속도 60%)',
        sets: { low: '6구 × 1세트', mid: '8구 × 2세트', high: '10구 × 2세트' },
        how: '컨디션이 낮거나 팔꿈치·손목·어깨가 아픈 날은 속도를 60%로 줄이고 짧은 푸시·드라이브만 칩니다. 그립은 가볍게, 통증이 3/10을 넘으면 그 자리에서 멈추세요.' }
    ]
  };
  var DRIVE_BACKHAND_STATS = {
    minutes: DRIVE_BACKHAND.minutes,
    headPct: DRIVE_BACKHAND.headPct,
    angularPct: DRIVE_BACKHAND.angularPct,
    pronationAngular: DRIVE_BACKHAND.pronationAngular,
    extensionAngular: DRIVE_BACKHAND.extensionAngular,
    followSec: DRIVE_BACKHAND.followSec,
    guardSpeedPct: DRIVE_BACKHAND.guardSpeedPct,
    condGuardMax: DRIVE_BACKHAND.condGuardMax,
    tiers: 3
  };
  DRIVE_BACKHAND.source = 'Phomsoupha, Jeuvrey & Laffaye, Human Sport Medicine 20(2):99-107, 2020 ' +
    '(DOI: 10.14529/hsm200212) · Wei, 한국운동역학회지 19(1):77, 2009 ' +
    '(DOI: 10.5103/kjsb.2009.19.1.077) · 이건희·임비오, 대한스포츠의학회지 38(1):37, 2020 ' +
    '(DOI: 10.5763/kjsm.2020.38.1.37)';
  DRIVE_BACKHAND.sourceShort = '참고 논문 · Phomsoupha 2020 Human Sport Medicine (전완 회전과 라켓 헤드 속도) · ' +
    'Wei 2009 한국운동역학회지 (드라이브 분절 순서·팔로우스루) · ' +
    '이건희·임비오 2020 대한스포츠의학회지 (백핸드 전완 근부하)';

  /* profile 은 { level, discipline } 객체이거나 급수 문자열 하나일 수 있습니다 */
  function guideProfileOf(profile) {
    if (profile == null) return {};
    if (typeof profile === 'string') return { level: profile };
    return profile;
  }

  /* 급수 → 드라이브·백핸드 단계 (low 초심·D조 / mid C조·B조 / high A조 이상) */
  function driveTierOf(level) {
    var tier = GRADE_TIER[gradeOf(level)];
    if (tier == null || tier < 0) return 'mid';
    if (tier <= 1) return 'low';
    if (tier <= 3) return 'mid';
    return 'high';
  }

  /* driveBackhandGuide(entry, profile)
   *   entry: { weakness, note, done, cond, intensity, pain, todayPains }
   *   profile: { level, discipline } (급수 문자열 하나만 넘겨도 됨)
   *   → { on, level:'weak'|'note'|'train'|'doubles', title, label, minutes, tier, tierLabel, guarded,
   *       why[], cue[], drills[], reason, advice, brief, short, line, guardLine, rehabLine, note,
   *       source, sourceShort, stats }
   * 켜지는 조건: 약점·메모·완료훈련에 드라이브·백핸드·푸시·전환·그립·평타가 있거나,
   *   주력종목이 복식/혼복이면서 컨디션·강도 기록이 있을 때.
   * 컨디션 4 이하이거나 팔꿈치·손목·어깨 통증이 있으면 세트 수·속도를 낮춥니다(guarded). */
  function driveBackhandGuide(entry, profile) {
    entry = entry || {};
    var prof = guideProfileOf(profile);
    var tier = driveTierOf(prof.level);
    var t = DRIVE_BACKHAND.tiers[tier];
    var weak = (entry.weakness || entry.weakSkills || []).filter(Boolean).map(String);
    var noteText = String(entry.note != null ? entry.note : (entry.text || ''));
    var done = (entry.done || []).filter(Boolean).map(String);
    var cond = entry.cond == null || entry.cond === '' ? null : Number(entry.cond);
    var intensity = entry.intensity == null || entry.intensity === '' ? null : Number(entry.intensity);
    var discipline = String(prof.discipline || entry.discipline || '');
    var pains = U.uniq((entry.pain || []).concat(entry.todayPains || []).filter(Boolean));

    var weakHit = '';
    for (var i = 0; i < weak.length && !weakHit; i++) {
      for (var a = 0; a < DRIVE_BACKHAND.weakWords.length; a++) {
        if (weak[i].indexOf(DRIVE_BACKHAND.weakWords[a]) >= 0) { weakHit = weak[i]; break; }
      }
    }
    var word = '';
    for (var k = 0; k < DRIVE_BACKHAND.noteWords.length; k++) {
      if (noteText.indexOf(DRIVE_BACKHAND.noteWords[k]) >= 0) { word = DRIVE_BACKHAND.noteWords[k]; break; }
    }
    var doneHit = '';
    for (var d = 0; d < done.length && !doneHit; d++) {
      for (var e = 0; e < DRIVE_BACKHAND.doneWords.length; e++) {
        if (done[d].indexOf(DRIVE_BACKHAND.doneWords[e]) >= 0) { doneHit = DRIVE_BACKHAND.doneWords[e]; break; }
      }
    }
    var isDoubles = false;
    for (var dw = 0; dw < DRIVE_BACKHAND.doublesWords.length; dw++) {
      if (discipline.indexOf(DRIVE_BACKHAND.doublesWords[dw]) >= 0) { isDoubles = true; break; }
    }
    var doublesHit = isDoubles && (cond != null || intensity != null) && !weakHit && !word && !doneHit;

    var on = !!weakHit || !!word || !!doneHit || doublesHit;
    var level = weakHit ? 'weak' : (word ? 'note' : (doneHit ? 'train' : (doublesHit ? 'doubles' : '')));

    var painHit = '';
    DRIVE_BACKHAND.painAreas.forEach(function (p) { if (!painHit && pains.indexOf(p) >= 0) painHit = p; });
    var lowCond = cond != null && cond <= DRIVE_BACKHAND.condGuardMax;
    var guarded = !!painHit || lowCond;

    if (!on) {
      return {
        on: false, level: '', title: '', label: '', minutes: 0, tier: tier, tierLabel: t.label, guarded: false,
        why: [], cue: [], drills: [], reason: '', advice: '', brief: '', short: '', line: '', guardLine: '',
        rehabLine: '', note: '', source: '', sourceShort: '', stats: DRIVE_BACKHAND_STATS
      };
    }

    var why = [];
    if (weakHit) why.push('약점 ' + weakHit);
    if (word) why.push('메모 ‘' + word + '’');
    if (doneHit) why.push('완료훈련 ' + doneHit);
    if (doublesHit) why.push((discipline.indexOf('혼') >= 0 ? '혼합복식' : '복식') + ' 주력 · 컨디션·강도 기록');
    if (painHit) why.push(painHit + ' 통증');
    if (lowCond) why.push('컨디션 ' + cond);

    var line = '전완을 돌리면(회내) 팔꿈치만 펴는 것보다 라켓 헤드가 약 ' + DRIVE_BACKHAND.headPct +
      '% 더 빨라지고 최대 각속도는 약 ' + DRIVE_BACKHAND.angularPct + '% 높았습니다. 드라이브는 어깨 → 팔꿈치 → 손목 순서로 ' +
      '힘이 넘어가고, 임팩트 뒤 팔로우스루가 자세 안정과 관절 부상 예방에 꼭 필요해요.';
    var cue = [
      '① 백핸드는 엄지 그립으로 미리 바꿔 잡기 — 공이 온 뒤에 바꾸면 반 박자 늦습니다.',
      '② 팔꿈치 힘은 빼고 어깨 → 팔꿈치 → 손목 순서로 — 몸쪽에서 먼 쪽으로 차례로 힘이 넘어가야 드라이브가 빨라집니다.',
      '③ 백핸드는 회내(예비 스트레치) → 회외(임팩트) — 라켓 면을 살짝 감아 준비했다가 임팩트에서 바깥으로 풀며 가속합니다.',
      '④ 맞힌 뒤 팔로우스루 ' + DRIVE_BACKHAND.followSec + '초 유지 — 팔로우스루가 있어야 자세가 안정되고 팔꿈치·손목 부상이 줄어듭니다.'
    ];
    if (guarded) {
      cue.push('오늘은 ' + (painHit ? painHit + ' 통증' : '컨디션 ' + cond) + '이 있어 속도를 ' +
        DRIVE_BACKHAND.guardSpeedPct + '%로 낮추고 세트를 줄입니다. 통증이 3/10을 넘으면 멈추세요.');
    }

    var drills;
    if (guarded) {
      drills = DRIVE_BACKHAND.guardDrills.map(function (x) {
        var sets = typeof x.sets === 'string' ? x.sets : (x.sets[tier] || x.sets.mid);
        return { name: x.name, sets: sets, how: x.how };
      });
    } else {
      drills = t.drills.map(function (x) { return { name: x.name, sets: x.sets, how: x.how }; });
    }

    var trigger = level === 'weak' ? '오늘 약점으로 ‘' + weakHit + '’를 골랐어요.'
      : level === 'note' ? '오늘 메모에 ‘' + word + '’라고 적었어요.'
        : level === 'train' ? '오늘 완료훈련에 ‘' + doneHit + '’를 넣었어요.'
          : (discipline.indexOf('혼') >= 0 ? '혼합복식' : '복식') + ' 주력이고 오늘 컨디션·강도 기록이 있어요.';
    var reason = trigger + ' ' + line;
    var guardLine = guarded
      ? '오늘은 ' + (painHit ? painHit + ' 통증' : '컨디션 ' + cond) + '이라 세트를 줄이고 속도를 ' +
        DRIVE_BACKHAND.guardSpeedPct + '%로 낮춥니다.' + (painHit ? ' ' + PAIN_RULE.stop : '')
      : '';
    var advice = guarded
      ? '가벼운 푸시·드라이브 ' + drills[0].sets + ' — 속도 ' + DRIVE_BACKHAND.guardSpeedPct + '%, 팔로우스루 ' + DRIVE_BACKHAND.followSec + '초만.'
      : t.line;
    var brief = '드라이브·백핸드 — ' + (guarded ? '속도 ' + DRIVE_BACKHAND.guardSpeedPct + '% · ' : '') +
      '엄지 그립 미리 · 어깨→팔꿈치→손목 · 백핸드는 회내→회외 · 팔로우스루 ' + DRIVE_BACKHAND.followSec + '초. ' +
      drills[0].sets + '.';

    return {
      on: true,
      level: level,
      title: DRIVE_BACKHAND.title,
      label: '분절 순서 · 회내→회외 · 약 ' + DRIVE_BACKHAND.minutes + '분',
      minutes: DRIVE_BACKHAND.minutes,
      tier: tier,
      tierLabel: t.label,
      guarded: guarded,
      why: why,
      cue: cue,
      drills: drills,
      reason: reason,
      advice: advice,
      brief: brief,
      short: brief,
      line: t.line,
      guardLine: guardLine,
      rehabLine: guarded
        ? '드라이브·백핸드 — 오늘은 속도 ' + DRIVE_BACKHAND.guardSpeedPct + '%로 낮춰 짧은 푸시·드라이브 ' + drills[0].sets + '만.'
        : '드라이브·백핸드 — ' + drills[0].name + ' ' + drills[0].sets + ' + 팔로우스루 ' + DRIVE_BACKHAND.followSec + '초 유지.',
      note: '회내·회외 수치는 포핸드 스매시를 비교한 실험이라 백핸드에서는 순서(회내로 감아 준비 → 회외로 풀며 임팩트)만 코칭 원리로 가져옵니다. ' +
        '실제 코트에서는 공 속도·자세에 따라 느낌이 다를 수 있어요.',
      source: DRIVE_BACKHAND.source,
      sourceShort: DRIVE_BACKHAND.sourceShort,
      stats: DRIVE_BACKHAND_STATS
    };
  }

  /* ---------- 백핸드 엘보 · 어깨 보호 — 통증 날 백핸드 하이클리어·스매시 제한 (bm-v1.200.0) ----------
   * [LEE20] 이건희·임비오, 대한스포츠의학회지 38(1):37, 2020 (DOI: 10.5763/kjsm.2020.38.1.37) —
   *   백핸드 하이클리어·스매시는 푸시·드라이브보다 위팔노근·긴노쪽손목폄근 근활성도와
   *   외측상과염(테니스 엘보) 위험이 유의하게 높음(p=0.046). 통증·피로 시 부하가 낮은 푸시·드라이브로
   *   대체하고 리버스 손목컬·전완 스트레칭·휴식을 권합니다.
   * [YANG25] Yang (2025), DOI: 10.54254/2753-8818/2025.au25371 —
   *   백핸드 클리어 시 어깨 외회전 부족이 극상근 편심 과부하(회전근개 손상)를 유발하므로 무리한
   *   백핸드 클리어 빈도를 줄이고 라운드 더 헤드 스텝·코어 회전을 보완합니다.
   * 발동: 아픈 부위에 팔꿈치·손목·전완·어깨가 있거나, 약점에 백핸드·하이클리어가 있으면서
   *       강도 8 이상(강) 또는 컨디션 5 이하.
   * 같은 입력이면 항상 같은 결과(순수 함수). */
  var BACKHAND_ELBOW = {
    title: '백핸드 엘보 · 어깨 보호',
    minutes: 8,
    painAreas: ['팔꿈치', '손목', '전완', '어깨'],
    weakWords: ['백핸드', '하이클리어', '백클리어'],
    hardIntensity: 8,
    condGuardMax: 5,
    painSafeMax: 3,
    pValue: 0.046,
    rules: [
      '오늘 백핸드 하이클리어·스매시는 빼기 — 머리 위 백핸드 대신 몸을 돌려 포핸드로 치는 라운드 더 헤드 풋워크로 받습니다.',
      '백핸드로 가야 하는 공은 낮게 — 백핸드 언더클리어·드라이브·푸시로 바꿔 팔꿈치·어깨 부담을 줄입니다.',
      '백핸드 클리어를 억지로 반복하지 않기 — 어깨가 뒤로 돌아가는 힘이 부족하면 극상근(회전근개)에 부담이 쌓이니 스텝과 코어 회전으로 먼저 자리를 잡습니다.'
    ],
    routine: [
      { name: '리버스 손목컬', sets: '10회 × 2세트',
        how: '손에 0.5L 물병이나 셔틀통을 들고 손바닥이 아래로 향하게 합니다. 손목을 천천히 위로 올렸다 3초에 걸쳐 내리기를 10회 × 2세트 — 통증이 3/10을 넘으면 무게를 빼고 바로 멈추세요.' },
      { name: '전완 스트레칭', sets: '30초 × 2회',
        how: '팔을 앞으로 쭉 뻗고 손바닥을 위로 돌린 뒤 반대손으로 손끝을 부드럽게 당겨 전완 안쪽을 30초, 손바닥을 아래로 돌려 바깥쪽을 30초 늘립니다. 통증이 3/10을 넘으면 당기지 마세요.' },
      { name: '휴식 · 냉찜질', sets: '오늘은 무리하지 않기',
        how: '팔꿈치·어깨가 아픈 날은 백핸드 오버헤드 샷을 쉬고, 10분 정도 냉찜질로 가라앉히세요. 통증이 며칠 이어지면 진료를 받는 게 좋습니다.' }
    ]
  };
  var BACKHAND_ELBOW_STATS = {
    minutes: BACKHAND_ELBOW.minutes,
    painSafeMax: BACKHAND_ELBOW.painSafeMax,
    hardIntensity: BACKHAND_ELBOW.hardIntensity,
    condGuardMax: BACKHAND_ELBOW.condGuardMax,
    pValue: BACKHAND_ELBOW.pValue,
    curlSets: '10회 × 2세트',
    stretchSec: 30,
    routineSteps: 3
  };
  BACKHAND_ELBOW.source = '이건희·임비오, 대한스포츠의학회지 38(1):37, 2020 (DOI: 10.5763/kjsm.2020.38.1.37) · ' +
    'Yang 2025 (DOI: 10.54254/2753-8818/2025.au25371)';
  BACKHAND_ELBOW.sourceShort = '참고 논문 · 이건희·임비오 2020 대한스포츠의학회지 (백핸드 전완 부하·테니스 엘보) · ' +
    'Yang 2025 (백핸드 클리어 어깨 회전·극상근)';

  /* backhandElbowGuide(entry, profile)
   *   entry: { weakness, note, done, cond, intensity, pain, todayPains }
   *   profile: { level, discipline }
   *   → { on, level:'pain'|'load', title, label, minutes, guarded, why[], rules[], routine[], reason,
   *       advice, brief, short, line, guardLine, rehabLine, note, source, sourceShort, stats }
   * 아픈 부위에 팔꿈치·손목·전완·어깨가 있거나, 약점에 백핸드·하이클리어가 있으면서
   * 강도 8 이상(강) 또는 컨디션 5 이하일 때 켜집니다. */
  function backhandElbowGuide(entry, profile) {
    entry = entry || {};
    var prof = guideProfileOf(profile);
    var weak = (entry.weakness || entry.weakSkills || []).filter(Boolean).map(String);
    var pains = U.uniq((entry.pain || []).concat(entry.todayPains || []).filter(Boolean));
    var todayPains = (entry.todayPains || entry.pain || []).filter(Boolean);
    var cond = entry.cond == null || entry.cond === '' ? null : Number(entry.cond);
    var intensity = entry.intensity == null || entry.intensity === '' ? null : Number(entry.intensity);

    var painHit = pains.filter(function (p) { return BACKHAND_ELBOW.painAreas.indexOf(p) >= 0; });
    var painTodayHit = todayPains.filter(function (p) { return BACKHAND_ELBOW.painAreas.indexOf(p) >= 0; });
    var weakHit = '';
    for (var i = 0; i < weak.length && !weakHit; i++) {
      for (var a = 0; a < BACKHAND_ELBOW.weakWords.length; a++) {
        if (weak[i].indexOf(BACKHAND_ELBOW.weakWords[a]) >= 0) { weakHit = weak[i]; break; }
      }
    }
    var hard = intensity != null && intensity >= BACKHAND_ELBOW.hardIntensity;
    var lowCond = cond != null && cond <= BACKHAND_ELBOW.condGuardMax;
    var loadHit = !!weakHit && (hard || lowCond);
    var on = painHit.length > 0 || loadHit;
    var level = painHit.length ? 'pain' : (loadHit ? 'load' : '');
    var guarded = painHit.length > 0;

    if (!on) {
      return {
        on: false, level: '', title: '', label: '', minutes: 0, guarded: false,
        why: [], rules: [], routine: [], reason: '', advice: '', brief: '', short: '', line: '', guardLine: '',
        rehabLine: '', note: '', source: '', sourceShort: '', stats: BACKHAND_ELBOW_STATS
      };
    }

    var why = [];
    if (painTodayHit.length) why.push('오늘 ' + painTodayHit.join('·') + ' 통증');
    else if (painHit.length) why.push('최근 일지 ' + painHit.join('·') + ' 통증');
    if (weakHit) why.push('약점 ' + weakHit);
    if (hard) why.push('강도 ' + intensity);
    if (lowCond) why.push('컨디션 ' + cond);

    var line = '백핸드 하이클리어·스매시는 푸시·드라이브보다 전완 근육(위팔노근·긴노쪽손목폄근) 부하와 ' +
      '외측상과염(테니스 엘보) 위험이 유의하게 높았습니다. 어깨가 뒤로 돌아가는 힘이 부족한 백핸드 클리어는 극상근(회전근개)에 ' +
      '부담을 주니, 통증·피로가 있는 날은 백핸드 오버헤드 샷을 줄이고 낮은 푸시·드라이브로 바꿔 주세요.';
    var rules = BACKHAND_ELBOW.rules.slice();
    var routine = BACKHAND_ELBOW.routine.map(function (x) { return { name: x.name, sets: x.sets, how: x.how }; });
    var trigger = painHit.length
      ? (painTodayHit.length ? '오늘 ' : '최근 일지에서 ') + painHit.join('·') + '을 아픈 부위로 남겼어요.'
      : '오늘 ' + withJosa(weakHit, '을', '를') + ' 약점으로 골랐고, ' + (hard ? '강도 ' + intensity : '컨디션 ' + cond) + '이라 부담이 큰 날이에요.';
    var reason = trigger + ' ' + line;
    var advice = '백핸드 하이클리어·스매시는 빼고 라운드 더 헤드·백핸드 푸시/드라이브로. ' +
      '리버스 손목컬 10회 × 2세트 + 전완 스트레칭 30초 × 2회.';
    var brief = '백핸드 엘보 — 오늘 백핸드 하이클리어·스매시는 빼고 라운드 더 헤드·백핸드 푸시/드라이브로 대체. ' +
      '리버스 손목컬·전완 스트레칭.';
    var guardLine = guarded
      ? painHit.join('·') + ' 통증이 있어 오늘은 백핸드 하이클리어·스매시를 제한합니다. ' + PAIN_RULE.stop +
        ' 통증이 ' + BACKHAND_ELBOW.painSafeMax + '/10 이하로 내려오면 낮은 백핸드 푸시·드라이브부터 다시 넣으세요.'
      : '';

    return {
      on: true,
      level: level,
      title: BACKHAND_ELBOW.title,
      label: '하이클리어·스매시 제한 · 약 ' + BACKHAND_ELBOW.minutes + '분',
      minutes: BACKHAND_ELBOW.minutes,
      guarded: guarded,
      why: why,
      rules: rules,
      routine: routine,
      reason: reason,
      advice: advice,
      brief: brief,
      short: brief,
      line: line,
      guardLine: guardLine,
      rehabLine: '백핸드 엘보 — 오늘 백핸드 하이클리어·스매시는 빼고 라운드 더 헤드·백핸드 푸시/드라이브로 대체 + 리버스 손목컬·전완 스트레칭.',
      note: '논문은 근활성도 비교 연구라 사람마다 다를 수 있고, 어깨 연구도 백핸드 클리어 자세를 분석한 내용입니다. ' +
        '통증이 3/10을 넘거나 며칠 이어지면 훈련을 멈추고 진료를 받으세요.',
      source: BACKHAND_ELBOW.source,
      sourceShort: BACKHAND_ELBOW.sourceShort,
      stats: BACKHAND_ELBOW_STATS
    };
  }

  /* ---------- 서브 · 3구 주도권 — 숏 백핸드 서브 SI/SC + 3구 압박 (bm-v1.203.0) ----------
   * [LIAO22] Liao (2022), 2022 Tokyo World Championships Men's Doubles Semi-finals & Finals
   *   notational analysis (DOI: 10.29011/2576-9596.100192) — 상위권 복식 조는 숏 백핸드 서브를
   *   안쪽(SI)·중앙(SC)에 집중시켜 리시브 반응 시간을 줄이고 3구 주도권을 선점합니다.
   *   전·중위 코트 주도 팀의 득점률이 높습니다.
   * [CARB20] Carboch & Kolářová (2020), Tactical variants in the beginning of the badminton rally
   *   between the genders, Studia Sportiva (DOI: 10.32725/sk.2020.032) — 남자 단·복식 숏 백핸드
   *   서브 비중 88%, 왼쪽 코트 서브 효율 약 3% 우위(남 53.4% vs 50.5% · 여 50.5% vs 47.7%),
   *   네트 리턴 후 후위 로브·3구 패턴 정리.
   * [GAW15] Gawin, Beyer & Seidler (2015), A competition analysis of the single and double
   *   disciplines in world-class badminton, IJPAS 15(1) (DOI: 10.1080/24748668.2015.11868846) —
   *   남복·혼복 평균 랠리 5.6~6.7초, 운동 시간 비중 약 20% → 6~10초 고밀도 3구 패턴 드릴.
   * 발동: 약점·메모·완료훈련에 서브·3구·주도권·숏서브·롱서브.
   * 분기: 종목(단식/복식)에 따라 서브 위치·3구 패턴·드릴 시간이 갈리고, 급수 3단계.
   * 가드: 컨디션 4 이하 또는 어깨·손목·무릎 통증 → 세트·강도(60%) 하향·폼 체크 전환.
   * 같은 입력이면 항상 같은 결과(순수 함수). */
  var SERVE_THIRD_SHOT = {
    title: '서브 · 3구 주도권',
    minutes: { singles: 9, doubles: 7 },
    weakWords: ['서브', '3구', '주도권', '숏서브', '롱서브', '숏 서브', '롱 서브'],
    noteWords: ['서브', '3구', '주도권', '숏서브', '롱서브', '숏 서브', '롱 서브'],
    doneWords: ['서브', '3구', '주도권'],
    doublesWords: ['복식', '혼복', '혼합', 'doubles'],
    singlesWords: ['단식', 'singles'],
    painAreas: ['어깨', '손목', '무릎'],
    condGuardMax: 4,
    guardSpeedPct: 60,
    shortServePct: 88,
    leftAdvPct: 3,
    leftMenPct: 53.4, rightMenPct: 50.5,
    leftWomenPct: 50.5, rightWomenPct: 47.7,
    rallySecMin: 5.6, rallySecMax: 6.7,
    workPct: 20,
    drillSecMin: 6, drillSecMax: 10,
    tiers: {
      low: {
        label: '초심~D조',
        doubles: {
          sets: '8개 × 2세트',
          line: '초심~D조 복식은 숏 백핸드 서브를 T라인(SI)·중앙(SC)에 몰고, 서브 후 전위로 붙어 3구를 앞에서 누르는 것부터 — 8개 × 2세트.',
          advice: '숏 백핸드 서브 8개 × 2세트(SI·SC) → 서브 후 전위 3구 압박 8구 × 2세트.',
          drills: [
            { name: '숏 백핸드 서브 — T라인(SI)·중앙(SC)', sets: '8개 × 2세트',
              how: '네트 위 10cm 안으로 떨어지는 숏 백핸드 서브를 T라인(SI)과 중앙(SC)에 번갈아 8개. 8개 중 6개가 두 곳에 떨어지면 성공이에요. 서브는 몸 앞에서 일정한 높이로 넣습니다.' },
            { name: '서브 → 전위 3구 압박', sets: '8구 × 2세트',
              how: '서브를 넣고 바로 전위(서비스 라인 부근)로 붙어 섭니다. 파트너가 리턴을 보내면 네트보다 10cm 위에서 첫 3구를 내려 치세요. 서브 후 제자리에 남지 않는 게 목표입니다.' }
          ]
        },
        singles: {
          sets: '10개 × 2세트',
          line: '초심~D조 단식은 숏·롱 서브를 반반 섞어 리시버를 흔들고, 리시브를 보낸 뒤 바로 중앙으로 복귀하세요 — 10개 × 2세트.',
          advice: '숏·롱 서브 번갈아 10개 × 2세트 → 리시브 후 중앙 복귀 10구 × 2세트.',
          drills: [
            { name: '숏·롱 서브 번갈아 — 5개씩', sets: '10개 × 2세트',
              how: '숏 서브 5개, 롱 서브(백코트 라인까지) 5개를 번갈아 넣습니다. 같은 준비 자세에서 출발해 상대가 숏인지 롱인지 알기 전에 움직이게 하세요.' },
            { name: '리시브 후 중앙 복귀', sets: '10구 × 2세트',
              how: '파트너가 서브를 넣으면 리시브를 되보낸 뒤 곧바로 중앙(센터)으로 돌아와 섭니다. 리시브를 보낸 자리에서 기다리지 말고, 상대가 칠 타이밍에 중앙에서 준비 자세를 만드세요.' }
          ]
        }
      },
      mid: {
        label: 'C~B조',
        doubles: {
          sets: '10개 × 3세트',
          line: 'C~B조 복식은 숏 백핸드 서브를 T라인(SI)·중앙(SC) 두 곳에 10개 중 7개 이상 — 리시버의 반응 시간을 줄이고, 서브 후 전위로 붙어 3구를 앞에서 내려 치고 후위 전환까지 이어 가세요.',
          advice: 'SI·SC 숏 서브 10개 × 3세트 → 서브 후 전위 3구 압박 10구 × 3세트.',
          drills: [
            { name: 'SI·SC 숏 백핸드 서브 — 두 곳만', sets: '10개 × 3세트',
              how: '숏 백핸드 서브를 T라인(SI)과 중앙(SC)만 본으로 넣습니다. 10개 중 7개 이상이 두 곳에 떨어지면 안쪽·중앙으로 리시버의 반응 시간을 줄이는 서브가 됩니다. 같은 자세에서 두 곳을 섞어 읽히지 않게 하세요.' },
            { name: '서브 → 전위 3구 압박 → 후위 전환', sets: '10구 × 3세트',
              how: '서브 후 전위로 붙어 3구를 앞에서 내려 치고, 파트너가 후위로 밀리면 바로 좌우 반씩 나눠 서세요. 3구를 내려 치지 못했을 때는 곧바로 수비 대형으로 돌아갑니다.' }
          ]
        },
        singles: {
          sets: '12개 × 3세트',
          line: 'C~B조 단식은 같은 준비 자세에서 숏·롱을 섞고, 왼쪽 코트에서 서브 효율이 약 3% 높았어요(남자 기준 53.4% vs 50.5%) — 리시브 후 중앙으로 복귀해 첫 3구를 잡으세요.',
          advice: '숏·롱 서브 12개 × 3세트 → 리시브 후 중앙 복귀 12구 × 3세트.',
          drills: [
            { name: '숏·롱 서브 — 같은 자세로 섞기', sets: '12개 × 3세트',
              how: '같은 준비 자세에서 숏 서브와 롱 서브를 6개씩 섞습니다. 라켓을 미리 뒤로 젖히지 말고 임팩트 직전에 힘을 조절해, 리시버가 출발 전에 길이를 읽지 못하게 하세요.' },
            { name: '리시브 후 중앙 복귀 → 첫 3구', sets: '12구 × 3세트',
              how: '파트너의 서브를 리시브로 되보낸 뒤 중앙으로 복귀합니다. 파트너의 3구가 오면 왼쪽 코트에서는 먼저 앞으로, 오른쪽 코트에서는 먼저 중앙으로 붙어 4구를 만들 준비를 하세요.' }
          ]
        }
      },
      high: {
        label: 'A조~자강·선수부',
        doubles: {
          sets: '12구 × 3세트',
          line: 'A조~자강·선수부 복식은 6~10초 안에 끝나는 고밀도 3구 패턴 — SI·SC 숏 서브로 시작해 3구를 앞에서 누르고, 리턴이 올 곳을 먼저 읽어 전위에서 마무리하세요.',
          advice: '6~10초 3구 패턴 12구 × 3세트 — SI·SC 숏 서브 + 전위 3구 마무리.',
          drills: [
            { name: '6~10초 고밀도 3구 패턴 — 서브→전위 압박', sets: '12구 × 3세트',
              how: '서브 넣고 전위로 붙어 3구를 내려 치는 한 패턴을 6~10초 안에 끝냅니다. 실제 남복·혼복 평균 랠리가 5.6~6.7초라 짧게 몰아치고 쉬어 가며 12구 중 몇 번을 주도권으로 이었는지 셉니다.' },
            { name: '리턴 코스 예측 → 전위 마무리', sets: '12구 × 3세트',
              how: 'SI·SC 서브를 섞으면서 상대 리시버가 직선·대각 중 어디로 고정하는지 읽고, 한 발 먼저 그 자리로 전위를 옮겨 3구를 끊습니다. 서브 두 곳이 번갈아 읽히지 않게 해야 예측이 통합니다.' }
          ]
        },
        singles: {
          sets: '12개 × 3세트',
          line: 'A조~자강·선수부 단식은 숏·롱에 스핀·드라이브 서브까지 섞어 리시브 패턴을 무너뜨리고, 리시브를 보낸 뒤 중앙으로 복귀해 첫 3구를 결정구로 가져가세요.',
          advice: '서브 12개 × 3세트(숏·롱·스핀 섞기) → 리시브 후 중앙 복귀 12구 × 3세트.',
          drills: [
            { name: '숏·롱 + 스핀·드라이브 서브 섞기', sets: '12개 × 3세트',
              how: '숏·롱·스핀·드라이브 서브를 3개씩 번갈아 12개. 같은 동작에서 셔틀의 궤적만 다르게 만들고, 리시버가 네트에서 얼마나 늦게 떨어지는지로 품질을 확인하세요.' },
            { name: '리시브 후 중앙 복귀 → 첫 3구 결정구', sets: '12구 × 3세트',
              how: '리시브를 되보낸 뒤 중앙으로 복귀하고, 상대가 짧게 띄우면 바로 3구 결정구를 칩니다. 리시브 후 제자리에 남아 먼 쪽을 뛰는 습관을 없애는 게 목표입니다.' }
          ]
        }
      }
    },
    guardDrills: {
      doubles: {
        name: '폼 체크 — SI·SC 숏 서브만 (강도 60%)',
        sets: { low: '6개 × 1세트', mid: '8개 × 2세트', high: '10개 × 2세트' },
        how: '컨디션이 낮거나 어깨·손목·무릎이 아픈 날은 서브 위치만 확인하고 힘은 60%로 줄입니다. 서브를 T라인(SI)·중앙(SC)에 넣어 보고, 통증이 3/10을 넘으면 그 자리에서 멈추세요.'
      },
      singles: {
        name: '폼 체크 — 숏·롱 서브 3개씩 (강도 60%)',
        sets: { low: '6개 × 1세트', mid: '8개 × 2세트', high: '10개 × 2세트' },
        how: '컨디션이 낮거나 어깨·손목·무릎이 아픈 날은 서브 폼만 확인하고 힘은 60%로 줄입니다. 숏·롱 서브를 3개씩 넣어 보고, 통증이 3/10을 넘으면 그 자리에서 멈추세요.'
      }
    }
  };
  var SERVE_THIRD_SHOT_STATS = {
    minutesDoubles: SERVE_THIRD_SHOT.minutes.doubles,
    minutesSingles: SERVE_THIRD_SHOT.minutes.singles,
    shortServePct: SERVE_THIRD_SHOT.shortServePct,
    leftAdvPct: SERVE_THIRD_SHOT.leftAdvPct,
    leftMenPct: SERVE_THIRD_SHOT.leftMenPct,
    rightMenPct: SERVE_THIRD_SHOT.rightMenPct,
    leftWomenPct: SERVE_THIRD_SHOT.leftWomenPct,
    rightWomenPct: SERVE_THIRD_SHOT.rightWomenPct,
    rallySecMin: SERVE_THIRD_SHOT.rallySecMin,
    rallySecMax: SERVE_THIRD_SHOT.rallySecMax,
    workPct: SERVE_THIRD_SHOT.workPct,
    drillSecMin: SERVE_THIRD_SHOT.drillSecMin,
    drillSecMax: SERVE_THIRD_SHOT.drillSecMax,
    condGuardMax: SERVE_THIRD_SHOT.condGuardMax,
    guardSpeedPct: SERVE_THIRD_SHOT.guardSpeedPct,
    tiers: 3, disciplines: 2
  };
  SERVE_THIRD_SHOT.source = 'Liao (2022), 2022 Tokyo World Championships Men\'s Doubles Semi-finals & Finals notational analysis ' +
    '(DOI: 10.29011/2576-9596.100192) · Carboch & Kolářová, Studia Sportiva 2020 ' +
    '(DOI: 10.32725/sk.2020.032) · Gawin, Beyer & Seidler, International Journal of Performance Analysis in Sport 15(1), 2015 ' +
    '(DOI: 10.1080/24748668.2015.11868846)';
  SERVE_THIRD_SHOT.sourceShort = '참고 논문 · Liao 2022 도쿄 세계선수권 남자복식 준결승·결승 분석 · ' +
    'Carboch & Kolářová 2020 Studia Sportiva (서브 전술·왼쪽 코트 우위) · ' +
    'Gawin 2015 IJPAS (랠리 시간·운동 비중)';

  /* 급수 → 서브·3구 단계 (low 초심~D조 / mid C~B조 / high A조~자강·선수부) */
  function serveThirdTierOf(level) {
    var tier = GRADE_TIER[gradeOf(level)];
    if (tier == null || tier < 0) return 'mid';
    if (tier <= 1) return 'low';
    if (tier <= 3) return 'mid';
    return 'high';
  }

  /* 종목 문자열 → 'doubles' | 'singles' (혼합복식·혼복·doubles 포함) */
  function serveThirdModeOf(discipline) {
    var s = String(discipline || '').toLowerCase();
    if (s.indexOf('단식') >= 0 || s.indexOf('single') >= 0) return 'singles';
    for (var i = 0; i < SERVE_THIRD_SHOT.doublesWords.length; i++) {
      if (s.indexOf(String(SERVE_THIRD_SHOT.doublesWords[i]).toLowerCase()) >= 0) return 'doubles';
    }
    return 'singles';
  }

  /* serveThirdShotGuide(entry, profile)
   *   entry: { weakness, note, done, cond, intensity, pain, todayPains }
   *   profile: { level, discipline } (급수 문자열 하나만 넘겨도 됨)
   *   → { on, level:'weak'|'note'|'train', title, label, minutes, tier, tierLabel, mode, disciplineLabel,
   *       guarded, why[], cue[], drills[], reason, advice, brief, short, line, guardLine, rehabLine, note,
   *       source, sourceShort, stats }
   * 켜지는 조건: 약점·메모·완료훈련에 서브·3구·주도권·숏서브·롱서브.
   * 복식은 SI/SC 숏 서브 + 전위 3구 압박, 단식은 숏/롱 서브 섞기 + 리시브 후 중앙 복귀.
   * 컨디션 4 이하이거나 어깨·손목·무릎 통증이 있으면 세트·강도(60%)를 낮춥니다(guarded). */
  function serveThirdShotGuide(entry, profile) {
    entry = entry || {};
    var prof = guideProfileOf(profile);
    var tier = serveThirdTierOf(prof.level);
    var t = SERVE_THIRD_SHOT.tiers[tier];
    var weak = (entry.weakness || entry.weakSkills || []).filter(Boolean).map(String);
    var noteText = String(entry.note != null ? entry.note : (entry.text || ''));
    var done = (entry.done || []).filter(Boolean).map(String);
    var cond = entry.cond == null || entry.cond === '' ? null : Number(entry.cond);
    var discipline = String(prof.discipline || entry.discipline || '');
    var mode = serveThirdModeOf(discipline);
    var disciplineLabel = mode === 'doubles' ? '복식' : '단식';
    var minutes = SERVE_THIRD_SHOT.minutes[mode];
    var pains = U.uniq((entry.pain || []).concat(entry.todayPains || []).filter(Boolean));

    var weakHit = '';
    for (var i = 0; i < weak.length && !weakHit; i++) {
      for (var a = 0; a < SERVE_THIRD_SHOT.weakWords.length; a++) {
        if (weak[i].indexOf(SERVE_THIRD_SHOT.weakWords[a]) >= 0) { weakHit = weak[i]; break; }
      }
    }
    var word = '';
    for (var k = 0; k < SERVE_THIRD_SHOT.noteWords.length; k++) {
      if (noteText.indexOf(SERVE_THIRD_SHOT.noteWords[k]) >= 0) { word = SERVE_THIRD_SHOT.noteWords[k]; break; }
    }
    var doneHit = '';
    for (var d = 0; d < done.length && !doneHit; d++) {
      for (var e = 0; e < SERVE_THIRD_SHOT.doneWords.length; e++) {
        if (done[d].indexOf(SERVE_THIRD_SHOT.doneWords[e]) >= 0) { doneHit = SERVE_THIRD_SHOT.doneWords[e]; break; }
      }
    }
    var on = !!weakHit || !!word || !!doneHit;
    var level = weakHit ? 'weak' : (word ? 'note' : (doneHit ? 'train' : ''));

    var painHit = '';
    SERVE_THIRD_SHOT.painAreas.forEach(function (p) { if (!painHit && pains.indexOf(p) >= 0) painHit = p; });
    var lowCond = cond != null && cond <= SERVE_THIRD_SHOT.condGuardMax;
    var guarded = !!painHit || lowCond;

    if (!on) {
      return {
        on: false, level: '', title: '', label: '', minutes: 0, tier: tier, tierLabel: t.label,
        mode: mode, disciplineLabel: disciplineLabel, guarded: false,
        why: [], cue: [], drills: [], reason: '', advice: '', brief: '', short: '', line: '', guardLine: '',
        rehabLine: '', note: '', source: '', sourceShort: '', stats: SERVE_THIRD_SHOT_STATS
      };
    }

    var why = [];
    if (weakHit) why.push('약점 ' + weakHit);
    if (word) why.push('메모 ‘' + word + '’');
    if (doneHit) why.push('완료훈련 ' + doneHit);
    if (painHit) why.push(painHit + ' 통증');
    if (lowCond) why.push('컨디션 ' + cond);

    var line = '복식 상위권은 숏 백핸드 서브를 T라인(SI)·중앙(SC)에 집중시켜 리시브 반응 시간을 줄이고 3구 주도권을 먼저 가져갔어요. ' +
      '남자 단·복식 서브의 ' + SERVE_THIRD_SHOT.shortServePct + '%가 숏 백핸드 서브였고, 왼쪽 코트 서브 효율은 약 ' +
      SERVE_THIRD_SHOT.leftAdvPct + '% 더 높았습니다. 실제 랠리는 ' + SERVE_THIRD_SHOT.rallySecMin + '~' +
      SERVE_THIRD_SHOT.rallySecMax + '초로 짧으니 ' + SERVE_THIRD_SHOT.drillSecMin + '~' + SERVE_THIRD_SHOT.drillSecMax +
      '초 안에 끝나는 3구 패턴으로 연습하세요.';
    var cue = [
      '① 숏 백핸드 서브가 기본 — 남자 단·복식 서브의 ' + SERVE_THIRD_SHOT.shortServePct + '%가 숏 백핸드 서브였습니다. 롱 서브부터 익히지 말고 숏 서브를 먼저 반복하세요.',
      '② 복식 서브 목표는 T라인(SI)·중앙(SC) 두 곳 — 안쪽과 중앙으로 몰아야 리시버가 방향을 늦게 읽습니다.',
      '③ 서브 후에는 바로 전위로 붙어 3구를 네트보다 10cm 위에서 내려 치기 — 3구 주도권이 그 랠리의 흐름을 정합니다.',
      '④ 단식은 같은 준비 자세에서 숏·롱을 섞기 — 왼쪽 코트 서브 효율이 약 ' + SERVE_THIRD_SHOT.leftAdvPct + '% 높았습니다(남자 53.4% vs 50.5%).',
      '⑤ 랠리 평균 ' + SERVE_THIRD_SHOT.rallySecMin + '~' + SERVE_THIRD_SHOT.rallySecMax + '초 · 운동 시간 비중 약 ' + SERVE_THIRD_SHOT.workPct + '% — 짧게 몰아치고 쉬어 가며 ' + SERVE_THIRD_SHOT.drillSecMin + '~' + SERVE_THIRD_SHOT.drillSecMax + '초 3구 패턴으로 연습하세요.'
    ];
    if (guarded) {
      cue.push('오늘은 ' + (painHit ? painHit + ' 통증' : '컨디션 ' + cond) + '이 있어 세트를 줄이고 강도를 ' +
        SERVE_THIRD_SHOT.guardSpeedPct + '%로 낮춥니다. 통증이 3/10을 넘으면 멈추세요.');
    }

    var d = t[mode];
    var drills;
    if (guarded) {
      var gd = SERVE_THIRD_SHOT.guardDrills[mode];
      drills = [{ name: gd.name, sets: gd.sets[tier] || gd.sets.mid, how: gd.how }];
    } else {
      drills = d.drills.map(function (x) { return { name: x.name, sets: x.sets, how: x.how }; });
    }

    var trigger = level === 'weak' ? '오늘 약점으로 ‘' + weakHit + '’를 골랐어요.'
      : level === 'note' ? '오늘 메모에 ‘' + word + '’라고 적었어요.'
        : '오늘 완료훈련에 ‘' + doneHit + '’를 넣었어요.';
    var reason = trigger + ' ' + line;
    var guardLine = guarded
      ? '오늘은 ' + (painHit ? painHit + ' 통증' : '컨디션 ' + cond) + '이라 세트를 줄이고 강도를 ' +
        SERVE_THIRD_SHOT.guardSpeedPct + '%로 낮춥니다.' + (painHit ? ' ' + PAIN_RULE.stop : '')
      : '';
    var advice = guarded
      ? '오늘은 ' + drills[0].name + ' ' + drills[0].sets + ' — 강도 ' + SERVE_THIRD_SHOT.guardSpeedPct + '%, 통증 3/10 넘으면 멈추기.'
      : d.advice;
    var brief = '서브·3구 — ' + (guarded ? '강도 ' + SERVE_THIRD_SHOT.guardSpeedPct + '% · ' : '') +
      (mode === 'doubles' ? 'SI·SC 숏 서브 + 전위 3구 압박' : '숏·롱 서브 섞기 + 리시브 후 중앙 복귀') +
      ' · ' + t.label + ' · ' + drills[0].sets + '.';

    return {
      on: true,
      level: level,
      title: SERVE_THIRD_SHOT.title,
      label: (mode === 'doubles' ? 'SI·SC 숏 서브 · 3구 압박' : '숏·롱 서브 · 중앙 복귀') + ' · 약 ' + minutes + '분',
      minutes: minutes,
      tier: tier,
      tierLabel: t.label,
      mode: mode,
      disciplineLabel: disciplineLabel,
      guarded: guarded,
      why: why,
      cue: cue,
      drills: drills,
      reason: reason,
      advice: advice,
      brief: brief,
      short: brief,
      line: d.line,
      guardLine: guardLine,
      rehabLine: guarded
        ? '서브·3구 — 오늘은 강도 ' + SERVE_THIRD_SHOT.guardSpeedPct + '% 폼 체크 ' + drills[0].sets + '만.'
        : '서브·3구 — ' + drills[0].name + ' ' + drills[0].sets + ' → ' + (mode === 'doubles' ? '서브 후 전위 3구 압박.' : '리시브 후 중앙 복귀.'),
      note: '논문들은 국제대회 상위권 복식·단식 경기 분석이라 동호인 경기에서는 비중이 조금 다를 수 있어요. ' +
        '서브 위치와 3구 패턴은 몸에 무리 없는 범위에서 반복하세요.',
      source: SERVE_THIRD_SHOT.source,
      sourceShort: SERVE_THIRD_SHOT.sourceShort,
      stats: SERVE_THIRD_SHOT_STATS
    };
  }

  /* ---------- 발목 염좌 예방 · 균형 훈련 — 주 3회 5~10분 신경근 루틴 (bm-v1.203.0) ----------
   * [PARK16] Park (2016), Journal of Korean Physical Therapy 28(4):243 (DOI: 10.18857/jkpt.2016.28.4.243) —
   *   만성 발목 불안정 배드민턴 동호인 20명 RCT: 신경근 훈련(주 3회, 6주)이 단순 균형 훈련보다 하지
   *   근활성도와 정적·동적 균형을 유의하게 향상.
   * [VASC18] de Vasconcelos et al. (2018), Clinical Rehabilitation (PMID 29996668, DOI: 10.1177/0269215518788683) —
   *   8편 RCT 메타분석(n=1,722): 고유수용감각/균형 훈련이 발목 염좌 발생률을 38% 감소(RR 0.62,
   *   95% CI 0.43~0.90), 동적 균형 도달거리(SEBT 후외측 +4.22cm, 후내측 +3.65cm) 개선.
   * [RIV17] Rivera et al. (2017), Journal of Athletic Training (DOI: 10.4085/1062-6050-52.11.16) —
   *   7편 RCT 체계적 문헌고찰(n=3,726): 재발(RR 0.64) 및 초발(RR 0.57) 염좌 위험 모두 유의미하게 감소.
   * [SUMA21] Sumartiningsih (2021), ACPES Journal (DOI: 10.15294/ajpesh.v1i1.46300) —
   *   배드민턴 선수 대상 주 3회 5~10분 균형 훈련 적용 근거.
   * 발동: 발목·아킬레스·염좌·접질림·착지·스텝 관련 키워드, 또는 컨디션 4 이하.
   * 급성 가드: 오늘 발목·아킬레스 통증 또는 붓기·접질림 직후 키워드면 점프·외발 균형을 즉시 중단하고
   *   냉찜질/거상/정형외과 진료로 분기(guarded: true).
   * 같은 입력이면 항상 같은 결과(순수 함수). */
  var ANKLE_BALANCE = {
    title: '발목 염좌 예방 · 균형 훈련',
    label: '주 3회 · 5~10분',
    minutes: 8,
    durationMin: 5,
    durationMax: 10,
    perWeek: 3,
    weeks: 6,
    condGuardMax: 4,
    painSafeMax: 3,
    lightSteps: 2,
    acuteWords: ['접질렀', '접질림', '방금 접질', '삐끗', '삐었', '부었', '붓기', '부어', '급성'],
    words: ['발목', '아킬레스', '염좌', '접질', '삐끗', '삐었', '착지', '스텝', '랜딩', '균형'],
    painAreas: ['발목', '아킬레스건'],
    steps: [
      { name: '한 발 서기 30초 × 좌우 2회',
        how: '한 발로 서서 30초 버티기, 좌우 2번입니다. 발바닥 전체로 디디고 무릎은 살짝 굽힌 채, 흔들리면 손을 짚어도 됩니다.' },
      { name: '눈 감고 한 발 서기 15초 × 좌우 2회',
        how: '1단계가 30초 동안 안 흔들리면 눈을 감고 15초입니다. 무서우면 벽 옆에서 하세요. 눈을 감으면 발목이 스스로 균형을 잡는 연습이 됩니다.' },
      { name: '한 발로 앞·옆·뒤로 뻗었다 돌아오기 — 각 방향 5회',
        how: '한 발로 서서 반대발을 앞·옆·뒤로 살짝 뻗었다가 발바닥 전체로 돌아옵니다. 최대한 멀리 뻗은 거리를 셋 중 한 곳만 기억해 두고, 주마다 조금씩 늘었는지 보세요.' },
      { name: '밴드로 발목 바깥으로 버티기 12회 × 좌우 2세트',
        how: '의자 다리에 밴드를 걸고 발끝을 몸 바깥으로 천천히 밀었다 돌아옵니다. 접질림을 막는 발목 바깥 근육을 채워요. 밴드가 없으면 벽을 짚고 발끝으로 바닥을 옆으로 미는 것만으로도 됩니다.' }
    ],
    acuteSteps: [
      { name: '즉시 중단 — 점프·외발 균형은 오늘 하지 않기',
        how: '방금 접질렀거나 붓기가 있으면 균형 훈련도 멈춥니다. 발목을 짓누르거나 돌리지 말고 편하게 올려 두세요.' },
      { name: '냉찜질 — 10~15분씩 하루 2~3회',
        how: '얼음주머니를 수건에 싸서 발목 바깥쪽에 10~15분 올립니다. 피부에 직접 대지 말고, 1~2시간 간격을 두고 반복하세요.' },
      { name: '거상 — 발을 심장보다 높게',
        how: '눕거나 앉아서 발목을 심장보다 높게 올려 붓기를 가라앉힙니다. 발목을 바닥에 대고 버티지 않는 게 좋습니다.' },
      { name: '정형외과 진료 — 붓기·체중 부하 기준',
        how: '붓기가 크거나 체중을 실을 수 없을 만큼 아프면, 며칠 기다리지 말고 정형외과에서 확인을 받으세요. 통증이 ' + 3 + '/10 이하로 내려오면 그때 1단계 한 발 서기부터 다시 시작합니다.' }
    ]
  };
  var ANKLE_BALANCE_STATS = {
    minutes: ANKLE_BALANCE.minutes,
    durationMin: ANKLE_BALANCE.durationMin,
    durationMax: ANKLE_BALANCE.durationMax,
    perWeek: ANKLE_BALANCE.perWeek,
    weeks: ANKLE_BALANCE.weeks,
    condGuardMax: ANKLE_BALANCE.condGuardMax,
    painSafeMax: ANKLE_BALANCE.painSafeMax,
    lightSteps: ANKLE_BALANCE.lightSteps,
    steps: ANKLE_BALANCE.steps.length,
    acuteSteps: ANKLE_BALANCE.acuteSteps.length,
    incidenceDropPct: 38,
    rr: 0.62, ciLow: 0.43, ciHigh: 0.90,
    sebtPostLatCm: 4.22, sebtPostMedCm: 3.65,
    recurrenceRR: 0.64, firstRR: 0.57,
    metaRcts: 8, metaN: 1722, reviewRcts: 7, reviewN: 3726, rctN: 20
  };
  ANKLE_BALANCE.source = 'Park, Journal of Korean Physical Therapy 28(4):243, 2016 (DOI: 10.18857/jkpt.2016.28.4.243) · ' +
    'de Vasconcelos et al., Clinical Rehabilitation 2018 (PMID 29996668, DOI: 10.1177/0269215518788683) · ' +
    'Rivera et al., Journal of Athletic Training 2017 (DOI: 10.4085/1062-6050-52.11.16) · ' +
    'Sumartiningsih, ACPES Journal 2021 (DOI: 10.15294/ajpesh.v1i1.46300)';
  ANKLE_BALANCE.sourceShort = '참고 논문 · Park 2016 한국물리치료학회지 (배드민턴 만성 발목 불안정 RCT) · ' +
    'de Vasconcelos 2018 Clinical Rehabilitation (발목 염좌 38%↓) · ' +
    'Rivera 2017 J Athl Train (재발·초발 위험 감소) · Sumartiningsih 2021 ACPES (주 3회 5~10분)';

  /* ankleBalanceGuide(entry, profile)
   *   entry: { weakness, note, done, cond, pain, todayPains }
   *   → { on, level:'acute'|'keyword'|'lowcond', title, label, minutes, guarded, why[], steps[],
   *       reason, advice, brief, short, line, guardLine, rehabLine, note, source, sourceShort, stats }
   * 발목·아킬레스·염좌·접질림·착지·스텝 키워드 또는 컨디션 4 이하일 때 켜집니다.
   * 오늘 발목·아킬레스 통증이나 급성 키워드(접질렀·삐끗·붓기 등)면 점프·외발 균형을 즉시 중단하고
   * 냉찜질·거상·정형외과 진료로 분기합니다(guarded). */
  function ankleBalanceGuide(entry, profile) {
    entry = entry || {};
    var weakSrc = entry.todayWeak != null ? entry.todayWeak : (entry.weakness || entry.weakSkills || []);
    var weak = weakSrc.filter(Boolean).map(String);
    var done = (entry.done || []).filter(Boolean).map(String);
    var noteText = String(entry.note != null ? entry.note : (entry.text || ''));
    var painAll = U.uniq((entry.pain || []).concat(entry.todayPains || []).filter(Boolean));
    var todayPains = (entry.todayPains || entry.pain || []).filter(Boolean);
    var cond = entry.cond == null || entry.cond === '' ? null : Number(entry.cond);

    var acutePain = '';
    ANKLE_BALANCE.painAreas.forEach(function (p) { if (!acutePain && todayPains.indexOf(p) >= 0) acutePain = p; });
    var pastPain = '';
    ANKLE_BALANCE.painAreas.forEach(function (p) { if (!pastPain && painAll.indexOf(p) >= 0) pastPain = p; });
    var acuteWord = '';
    for (var i = 0; i < ANKLE_BALANCE.acuteWords.length; i++) {
      if (noteText.indexOf(ANKLE_BALANCE.acuteWords[i]) >= 0) { acuteWord = ANKLE_BALANCE.acuteWords[i]; break; }
    }
    var word = '';
    var weakHit = '';
    for (var j = 0; j < weak.length && !weakHit; j++) {
      for (var a = 0; a < ANKLE_BALANCE.words.length; a++) {
        if (weak[j].indexOf(ANKLE_BALANCE.words[a]) >= 0) { weakHit = weak[j]; word = ANKLE_BALANCE.words[a]; break; }
      }
    }
    var doneHit = '';
    for (var d = 0; d < done.length && !doneHit; d++) {
      for (var e = 0; e < ANKLE_BALANCE.words.length; e++) {
        if (done[d].indexOf(ANKLE_BALANCE.words[e]) >= 0) { doneHit = ANKLE_BALANCE.words[e]; break; }
      }
    }
    var noteWord = '';
    for (var k = 0; k < ANKLE_BALANCE.words.length; k++) {
      if (noteText.indexOf(ANKLE_BALANCE.words[k]) >= 0) { noteWord = ANKLE_BALANCE.words[k]; break; }
    }
    var lowCond = cond != null && cond <= ANKLE_BALANCE.condGuardMax;
    var acute = !!acutePain || !!acuteWord;
    var keywordHit = !acute && (!!weakHit || !!doneHit || !!noteWord || !!pastPain);
    var on = acute || keywordHit || lowCond;
    var level = acute ? 'acute' : (keywordHit ? 'keyword' : (lowCond ? 'lowcond' : ''));
    var guarded = acute;

    if (!on) {
      return {
        on: false, level: '', title: '', label: '', minutes: 0, guarded: false,
        why: [], steps: [], reason: '', advice: '', brief: '', short: '', line: '', guardLine: '',
        rehabLine: '', note: '', source: '', sourceShort: '', stats: ANKLE_BALANCE_STATS
      };
    }

    var why = [];
    if (acutePain) why.push('오늘 ' + acutePain + ' 통증');
    else if (pastPain) why.push('최근 일지 ' + pastPain + ' 통증');
    if (acuteWord) why.push('메모 ‘' + acuteWord + '’');
    if (weakHit) why.push('약점 ' + weakHit);
    if (doneHit) why.push('완료훈련 ' + doneHit);
    if (noteWord && !acuteWord) why.push('메모 ‘' + noteWord + '’');
    if (lowCond) why.push('컨디션 ' + cond);

    var line = '균형 감각 훈련은 발목 염좌 발생을 ' + ANKLE_BALANCE_STATS.incidenceDropPct +
      '% 줄였고(논문 8편을 묶은 분석), 재발 위험은 ' + Math.round((1 - ANKLE_BALANCE_STATS.recurrenceRR) * 100) +
      '%·초발 위험은 ' + Math.round((1 - ANKLE_BALANCE_STATS.firstRR) * 100) +
      '% 낮췄습니다. 배드민턴 동호인 대상 연구에서도 주 ' + ANKLE_BALANCE.perWeek + '회 ' +
      ANKLE_BALANCE.weeks + '주 균형·자세 훈련이 단순 균형 훈련보다 균형을 더 좋게 했어요.';

    if (acute) {
      var aSteps = ANKLE_BALANCE.acuteSteps.map(function (s) { return { name: s.name, how: s.how }; });
      var aTrigger = acutePain ? '오늘 ' + acutePain + '을 아픈 부위로 남겼어요.'
        : '메모에 ‘' + acuteWord + '’라고 적었어요.';
      var aReason = aTrigger + ' 방금 접질렀거나 붓기가 있을 때는 균형 훈련보다 발목을 보호하는 게 먼저예요. ' +
        '점프·외발 균형은 즉시 멈추고 냉찜질·거상으로 붓기를 가라앉힌 뒤, 붓기가 크거나 체중을 못 실으면 정형외과 진료를 받으세요.';
      return {
        on: true,
        level: level,
        title: ANKLE_BALANCE.title,
        label: '급성 발목 — 점프·균형 중단 · 냉찜질·거상',
        minutes: 0,
        guarded: true,
        why: why,
        steps: aSteps,
        reason: aReason,
        advice: '오늘은 점프·외발 균형을 멈추고 냉찜질 10~15분 + 거상. 붓기가 크거나 체중을 못 실으면 정형외과 진료.',
        brief: '발목 급성 — 점프·외발 균형 중단, 냉찜질·거상·정형외과 진료.',
        short: '발목 급성 — 점프·외발 균형 중단, 냉찜질·거상·정형외과 진료.',
        line: line,
        guardLine: (acutePain ? acutePain + ' 통증' : '메모 ‘' + acuteWord + '’') + '이 있어 오늘은 점프·외발 균형을 즉시 중단합니다. ' +
          PAIN_RULE.stop + ' 냉찜질 10~15분·거상으로 붓기를 가라앉히고, 붓기가 크거나 체중을 못 실으면 정형외과 진료를 받으세요.',
        rehabLine: '발목 급성 — 오늘 점프·외발 균형 중단, 냉찜질·거상, 붓기 크면 정형외과 진료.',
        note: '보호 단계에서는 발목을 짓누르거나 돌리지 말고 냉찜질·거상만 하세요. 통증이 ' + ANKLE_BALANCE.painSafeMax +
          '/10 이하로 내려오고 붓기가 가라앉으면 한 발 서기 1단계부터 다시 시작합니다.',
        source: ANKLE_BALANCE.source,
        sourceShort: ANKLE_BALANCE.sourceShort,
        stats: ANKLE_BALANCE_STATS
      };
    }

    var list = lowCond && !keywordHit ? ANKLE_BALANCE.steps.slice(0, ANKLE_BALANCE.lightSteps) : ANKLE_BALANCE.steps;
    var steps = list.map(function (s) { return { name: s.name, how: s.how }; });
    var trigger2 = weakHit ? '오늘 약점으로 ‘' + weakHit + '’를 골랐어요.'
      : doneHit ? '오늘 완료훈련에 ‘' + doneHit + '’를 넣었어요.'
        : noteWord ? '오늘 메모에 ‘' + noteWord + '’라고 적었어요.'
          : pastPain ? '최근 일지에서 ' + pastPain + '을 아픈 부위로 남겼어요.'
            : '오늘 컨디션이 ' + cond + '로 낮아요.';
    var reason = trigger2 + ' 한 번 접질린 발목은 같은 쪽을 또 접질리기 쉬워서, 방향을 바꾸기 직전 발이 버텨 주는 균형 감각을 채우는 게 먼저예요.';
    var advice = lowCond && !keywordHit
      ? '오늘은 1~2단계만 5분 — 한 발 서기 30초 × 좌우 2회부터.'
      : '한 발 서기 30초 × 좌우 2회부터 — 주 ' + ANKLE_BALANCE.perWeek + '회, 한 번에 ' +
        ANKLE_BALANCE.durationMin + '~' + ANKLE_BALANCE.durationMax + '분, ' + ANKLE_BALANCE.weeks + '주.';
    var brief = '발목 균형 — 한 발 서기부터 주 ' + ANKLE_BALANCE.perWeek + '회 ' +
      ANKLE_BALANCE.durationMin + '~' + ANKLE_BALANCE.durationMax + '분, ' + ANKLE_BALANCE.weeks +
      '주. 균형 훈련으로 발목 염좌 발생 ' + ANKLE_BALANCE_STATS.incidenceDropPct + '% 감소.';

    return {
      on: true,
      level: level,
      title: ANKLE_BALANCE.title,
      label: ANKLE_BALANCE.label,
      minutes: ANKLE_BALANCE.minutes,
      guarded: false,
      why: why,
      steps: steps,
      reason: reason,
      advice: advice,
      brief: brief,
      short: brief,
      line: line,
      guardLine: '',
      rehabLine: '발목 균형 — 한 발 서기 30초부터 주 ' + ANKLE_BALANCE.perWeek + '회 ' +
        ANKLE_BALANCE.durationMin + '~' + ANKLE_BALANCE.durationMax + '분.',
      note: '논문들은 균형 훈련을 주 ' + ANKLE_BALANCE.perWeek + '회 이상 ' + ANKLE_BALANCE.weeks +
        '주 내외로 적용했습니다. 통증이 ' + ANKLE_BALANCE.painSafeMax +
        '/10을 넘거나 붓기가 있으면 훈련하지 말고 진료를 먼저 받으세요.',
      source: ANKLE_BALANCE.source,
      sourceShort: ANKLE_BALANCE.sourceShort,
      stats: ANKLE_BALANCE_STATS
    };
  }

  /* ---------- 드롭 · 클리어 동일 폼 위장 — 임팩트 직전까지 같은 폼 (bm-v1.205.0) ----------
   * [PARK19] Park et al. (2019), Perception (DOI: 10.1177/0301006619837874, PMID 30895874) —
   *   숙련자는 시선·고개 같은 비운동학적 정보보다 어깨·팔·라켓 운동학적 단서로 구질을 읽습니다.
   *   → 임팩트 직전까지 같은 폼을 유지하는 것이 핵심입니다.
   * [SONG03] Song (2003), Korean Journal of Sport Biomechanics (DOI: 10.5103/kjsb.2003.13.3.217) —
   *   드롭과 클리어는 단계별 소요시간·팔꿈치/손목 각도 곡선이 비슷하고, 드롭은 클리어보다
   *   타점이 살짝 앞쪽(85.6° vs 87.7°)·상체 전경(80.7° vs 85.0°)이라 임팩트에서 감속·각도로 구분합니다.
   * [KJSB05] Korean Journal of Sport Biomechanics (2005) (DOI: 10.5103/kjsb.2005.15.1.221) —
   *   상위권 선수는 수직 중심 이동을 줄이고 라켓 헤드 속도를 유지합니다.
   * 발동: 약점·메모·완료훈련에 드롭·클리어·위장·같은 폼·동일 폼·슬로우드롭·패스트드롭·어택클리어.
   * 분기: 급수 3단계(초심~D조 / C~B조 / A조~자강·선수부) × 종목(단식 하이클리어·슬로우드롭 깊이 /
   *   복식 패스트드롭·어택클리어 전위 압박).
   * 가드: 컨디션 4 이하 또는 어깨·팔꿈치·손목 통증 → 풀파워 클리어·오버헤드 스윙 횟수를 줄이고
   *   강도 60% 폼 체크로 하향(guarded).
   *   2026-12-20 18:00 점검 — 무릎 통증도 가드에 넣습니다. 전위 압박·앞뒤 이동 드릴은 빼고
   *   제자리에서 하는 같은 폼 폼 체크(강도 60%)로 바꿉니다(하체 드릴 쉼 안내와 어긋나지 않게).
   * 같은 입력이면 항상 같은 결과(순수 함수). */
  var DROP_CLEAR_DISGUISE = {
    title: '드롭 · 클리어 위장',
    minutes: { singles: 10, doubles: 8 },
    weakWords: ['드롭', '클리어', '위장', '같은 폼', '동일 폼', '슬로우드롭', '패스트드롭', '어택클리어'],
    noteWords: ['드롭', '클리어', '위장', '같은 폼', '동일 폼', '슬로우드롭', '패스트드롭', '어택클리어'],
    doneWords: ['드롭', '클리어', '위장'],
    doublesWords: ['복식', '혼복', '혼합', 'doubles'],
    singlesWords: ['단식', 'singles'],
    painAreas: ['어깨', '팔꿈치', '손목'],
    condGuardMax: 4,
    guardSpeedPct: 60,
    contactClearDeg: 87.7, contactDropDeg: 85.6,
    trunkClearDeg: 85.0, trunkDropDeg: 80.7,
    tiers: {
      low: {
        label: '초심~D조',
        doubles: {
          sets: '8개 × 2세트',
          line: '초심~D조 복식은 같은 백스윙에서 패스트드롭과 어택클리어를 반반 섞어요 — 8개 × 2세트, 임팩트 순간에만 힘을 빼거나 더 싣습니다.',
          advice: '같은 폼 패스트드롭·어택클리어 8개 × 2세트 → 전위 압박 8구 × 2세트.',
          drills: [
            { name: '같은 백스윙 — 패스트드롭·어택클리어 번갈아', sets: '8개 × 2세트',
              how: '파트너가 띄운 공을 같은 백스윙 자세로 받아 패스트드롭 4개, 어택클리어 4개를 번갈아 칩니다. 라켓을 젖히는 각도와 팔꿈치 높이를 똑같이 유지하고, 임팩트 순간에만 힘을 뺄지 실을지 정하세요.' },
            { name: '패스트드롭 → 전위 압박 3구', sets: '8구 × 2세트',
              how: '패스트드롭을 네트 앞쪽으로 떨어뜨린 뒤 바로 전위로 붙어 3구를 내려 칩니다. 어택클리어를 섞어 상대를 뒤로 밀어 놓고 다시 패스트드롭으로 전위를 노리세요.' }
          ]
        },
        singles: {
          sets: '10개 × 2세트',
          line: '초심~D조 단식은 같은 폼에서 하이클리어와 슬로우드롭을 번갈아 — 깊이 차이로 상대를 앞뒤로 움직이게 하세요. 10개 × 2세트.',
          advice: '하이클리어·슬로우드롭 같은 폼 10개 × 2세트 → 앞뒤 이동 강요 10구 × 2세트.',
          drills: [
            { name: '같은 폼 — 하이클리어·슬로우드롭 번갈아', sets: '10개 × 2세트',
              how: '같은 백스윙에서 하이클리어 5개, 슬로우드롭 5개를 번갈아 넣습니다. 하이클리어는 백코트 라인까지, 슬로우드롭은 네트 앞에 떨어뜨리세요. 임팩트 직전까지 팔과 라켓 모양을 똑같이 유지하는 게 핵심입니다.' },
            { name: '하이클리어 → 슬로우드롭 앞뒤 이동', sets: '10구 × 2세트',
              how: '하이클리어로 상대를 뒤로 밀어 놓고, 다음 공은 슬로우드롭으로 네트 앞에 떨어뜨립니다. 상대가 뒤에서 앞으로 뛰어오는 거리를 늘리는 연습이에요.' }
          ]
        }
      },
      mid: {
        label: 'C~B조',
        doubles: {
          sets: '10개 × 3세트',
          line: 'C~B조 복식은 같은 백스윙에서 패스트드롭·어택클리어를 10개 중 7개 이상 같은 폼으로 — 임팩트 순간 각도만 살짝 바꿔 전위 압박을 유지하세요.',
          advice: '같은 폼 패스트드롭·어택클리어 10개 × 3세트 → 전위 압박 10구 × 3세트.',
          drills: [
            { name: '같은 폼 — 패스트드롭·어택클리어 7/10', sets: '10개 × 3세트',
              how: '패스트드롭과 어택클리어를 같은 백스윙에서 섞습니다. 10개 중 7개 이상이 상대에게 같은 준비 동작으로 보이면 성공이에요. 임팩트 순간에만 라켓을 감속하거나 손목을 더 세우세요.' },
            { name: '어택클리어 → 패스트드롭 전위 압박', sets: '10구 × 3세트',
              how: '어택클리어로 상대 후위를 밀어 낸 뒤 패스트드롭으로 전위를 흔들고, 바로 전위로 붙어 3구를 내려 치세요. 두 구질이 같은 폼에서 나오면 상대 첫발이 늦어집니다.' }
          ]
        },
        singles: {
          sets: '12개 × 3세트',
          line: 'C~B조 단식은 임팩트 직전까지 같은 폼을 유지하고, 드롭은 클리어보다 타점을 살짝 앞(85.6° vs 87.7°)·상체를 조금 더 기울여(80.7° vs 85.0°) 각도로 구분하세요.',
          advice: '하이클리어·슬로우드롭 같은 폼 12개 × 3세트 → 앞뒤 이동 강요 12구 × 3세트.',
          drills: [
            { name: '같은 폼 — 하이클리어·슬로우드롭 12개', sets: '12개 × 3세트',
              how: '같은 백스윙에서 하이클리어와 슬로우드롭을 6개씩 번갈아 칩니다. 타점은 드롭을 살짝 앞에서 잡고, 임팩트 순간 라켓을 감속해 각도로만 구질을 나누세요.' },
            { name: '앞뒤 이동 강요 — 클리어 후 드롭 연결', sets: '12구 × 3세트',
              how: '하이클리어로 상대를 뒤로 보낸 뒤 다음 공을 슬로우드롭으로 떨어뜨립니다. 상대가 뒤에서 앞으로 뛰는지, 앞에서 뒤로 뛰는지 세어 보며 앞뒤 이동을 강요하세요.' }
          ]
        }
      },
      high: {
        label: 'A조~자강·선수부',
        doubles: {
          sets: '12구 × 3세트',
          line: 'A조~자강·선수부 복식은 임팩트 직전까지 어깨·팔·라켓 궤적을 똑같이 유지 — 라켓 헤드 속도를 떨어뜨리지 않고 패스트드롭·어택클리어로 전위 압박을 이어 가세요.',
          advice: '같은 폼 패스트드롭·어택클리어 12구 × 3세트 — 전위 압박 유지.',
          drills: [
            { name: '같은 폼 — 패스트드롭·어택클리어 12구', sets: '12구 × 3세트',
              how: '상대 후위가 어느 쪽으로 출발하는지 보며 패스트드롭과 어택클리어를 같은 폼으로 섞습니다. 라켓 헤드 속도는 끝까지 유지하고, 임팩트 순간에만 각도와 감속으로 구질을 정하세요.' },
            { name: '전위 압박 유지 — 드롭 후 3구 마무리', sets: '12구 × 3세트',
              how: '패스트드롭으로 상대 전위를 끌어낸 뒤 곧바로 전위로 붙어 3구를 내려 치고, 어택클리어를 섞어 상대 수비 대형을 무너뜨립니다. 두 구질이 같은 폼에서 나와야 상대가 먼저 움직입니다.' }
          ]
        },
        singles: {
          sets: '12개 × 3세트',
          line: 'A조~자강·선수부 단식은 수직 중심 이동을 줄이고 라켓 헤드 속도를 유지한 채, 같은 폼에서 하이클리어·슬로우드롭을 임팩트 순간에만 갈라요.',
          advice: '하이클리어·슬로우드롭 같은 폼 12개 × 3세트 → 앞뒤 이동 강요 12구 × 3세트.',
          drills: [
            { name: '같은 폼 — 하이클리어·슬로우드롭 12개', sets: '12개 × 3세트',
              how: '같은 백스윙에서 하이클리어와 슬로우드롭을 6개씩 번갈아 칩니다. 수직 중심 이동을 줄이고 라켓 헤드 속도를 유지해, 상대가 임팩트 직전까지 구질을 읽지 못하게 하세요.' },
            { name: '앞뒤 이동 강요 — 깊이로 흔들기', sets: '12구 × 3세트',
              how: '하이클리어는 백코트 라인까지 깊게, 슬로우드롭은 네트 바로 앞에 떨어뜨립니다. 두 구질의 깊이 차이를 크게 만드는 것이 목표예요.' }
          ]
        }
      }
    },
    guardDrills: {
      doubles: {
        name: '폼 체크 — 같은 폼 패스트드롭만 (강도 60%)',
        sets: { low: '6개 × 1세트', mid: '8개 × 2세트', high: '10개 × 2세트' },
        how: '컨디션이 낮거나 어깨·팔꿈치·손목이 아픈 날은 풀파워 클리어와 오버헤드 스윙 횟수를 줄이고 강도 60%로 폼만 확인합니다. 같은 백스윙에서 패스트드롭을 가볍게 넣어 보고, 통증이 3/10을 넘으면 그 자리에서 멈추세요.'
      },
      singles: {
        name: '폼 체크 — 같은 폼 슬로우드롭만 (강도 60%)',
        sets: { low: '6개 × 1세트', mid: '8개 × 2세트', high: '10개 × 2세트' },
        how: '컨디션이 낮거나 어깨·팔꿈치·손목이 아픈 날은 풀파워 클리어·오버헤드 스윙 횟수를 줄이고 강도 60%로 폼만 확인합니다. 같은 백스윙에서 슬로우드롭을 가볍게 넣어 보고, 통증이 3/10을 넘으면 그 자리에서 멈추세요.'
      }
    },
    /* 2026-12-20 18:00 점검 — 무릎 통증 가드: 전위 압박·앞뒤 이동 없이 제자리 폼 체크만 */
    guardDrillsKnee: {
      doubles: {
        name: '제자리 폼 체크 — 같은 폼 패스트드롭만 (이동 없음 · 강도 60%)',
        sets: { low: '6개 × 1세트', mid: '8개 × 2세트', high: '10개 × 2세트' },
        how: '무릎이 아픈 날은 전위로 붙는 이동과 앞뒤 압박은 빼고 제자리에 서서 같은 백스윙에서 패스트드롭만 강도 60%로 가볍게 넣어 봅니다. 무릎이 안쪽으로 무너지지 않게 발바닥 정렬을 보고, 통증이 3/10을 넘으면 그 자리에서 멈추세요.'
      },
      singles: {
        name: '제자리 폼 체크 — 같은 폼 슬로우드롭만 (이동 없음 · 강도 60%)',
        sets: { low: '6개 × 1세트', mid: '8개 × 2세트', high: '10개 × 2세트' },
        how: '무릎이 아픈 날은 앞뒤로 뛰어오는 이동은 빼고 제자리에 서서 같은 백스윙에서 슬로우드롭만 강도 60%로 가볍게 넣어 봅니다. 무릎이 안쪽으로 무너지지 않게 발바닥 정렬을 보고, 통증이 3/10을 넘으면 그 자리에서 멈추세요.'
      }
    }
  };
  var DROP_CLEAR_DISGUISE_STATS = {
    minutesSingles: DROP_CLEAR_DISGUISE.minutes.singles,
    minutesDoubles: DROP_CLEAR_DISGUISE.minutes.doubles,
    contactClearDeg: DROP_CLEAR_DISGUISE.contactClearDeg,
    contactDropDeg: DROP_CLEAR_DISGUISE.contactDropDeg,
    trunkClearDeg: DROP_CLEAR_DISGUISE.trunkClearDeg,
    trunkDropDeg: DROP_CLEAR_DISGUISE.trunkDropDeg,
    condGuardMax: DROP_CLEAR_DISGUISE.condGuardMax,
    guardSpeedPct: DROP_CLEAR_DISGUISE.guardSpeedPct,
    tiers: 3, disciplines: 2, doiCount: 3
  };
  DROP_CLEAR_DISGUISE.source = 'Park et al., Perception 2019 (DOI: 10.1177/0301006619837874, PMID 30895874) · ' +
    'Song, Korean Journal of Sport Biomechanics 2003 (DOI: 10.5103/kjsb.2003.13.3.217) · ' +
    'Korean Journal of Sport Biomechanics 2005 (DOI: 10.5103/kjsb.2005.15.1.221)';
  DROP_CLEAR_DISGUISE.sourceShort = '참고 논문 · Park 2019 Perception (숙련자는 어깨·팔·라켓 운동학 단서로 구질 읽기) · ' +
    'Song 2003 한국운동역학회지 (드롭·클리어 타점·상체 각도) · ' +
    '한국운동역학회지 2005 (수직 이동↓·라켓 헤드 속도 유지)';

  /* 급수 → 드롭·클리어 위장 단계 (low 초심~D조 / mid C~B조 / high A조~자강·선수부) */
  function dropClearTierOf(level) {
    var tier = GRADE_TIER[gradeOf(level)];
    if (tier == null || tier < 0) return 'mid';
    if (tier <= 1) return 'low';
    if (tier <= 3) return 'mid';
    return 'high';
  }

  /* 종목 문자열 → 'doubles' | 'singles' (혼합복식·혼복·doubles 포함) */
  function dropClearModeOf(discipline) {
    var s = String(discipline || '').toLowerCase();
    if (s.indexOf('단식') >= 0 || s.indexOf('single') >= 0) return 'singles';
    for (var i = 0; i < DROP_CLEAR_DISGUISE.doublesWords.length; i++) {
      if (s.indexOf(String(DROP_CLEAR_DISGUISE.doublesWords[i]).toLowerCase()) >= 0) return 'doubles';
    }
    return 'singles';
  }

  /* dropClearDisguiseGuide(entry, profile)
   *   entry: { weakness, note, done, cond, intensity, pain, todayPains }
   *   profile: { level, discipline } (급수 문자열 하나만 넘겨도 됨)
   *   → { on, level:'weak'|'note'|'train', title, label, minutes, tier, tierLabel, mode, disciplineLabel,
   *       guarded, why[], cue[], drills[], reason, advice, brief, short, line, guardLine, rehabLine, note,
   *       source, sourceShort, stats }
   * 켜지는 조건: 약점·메모·완료훈련에 드롭·클리어·위장·같은 폼·동일 폼·슬로우드롭·패스트드롭·어택클리어.
   * 복식은 패스트드롭·어택클리어 전위 압박, 단식은 하이클리어·슬로우드롭 깊이로 앞뒤 이동 강요.
   * 컨디션 4 이하이거나 어깨·팔꿈치·손목 통증이 있으면 풀파워 클리어·오버헤드 스윙을 줄입니다(guarded). */
  function dropClearDisguiseGuide(entry, profile) {
    entry = entry || {};
    var prof = guideProfileOf(profile);
    var tier = dropClearTierOf(prof.level);
    var t = DROP_CLEAR_DISGUISE.tiers[tier];
    var weak = (entry.weakness || entry.weakSkills || []).filter(Boolean).map(String);
    var noteText = String(entry.note != null ? entry.note : (entry.text || ''));
    var done = (entry.done || []).filter(Boolean).map(String);
    var cond = entry.cond == null || entry.cond === '' ? null : Number(entry.cond);
    var discipline = String(prof.discipline || entry.discipline || '');
    var mode = dropClearModeOf(discipline);
    var disciplineLabel = mode === 'doubles' ? '복식' : '단식';
    var minutes = DROP_CLEAR_DISGUISE.minutes[mode];
    var pains = U.uniq((entry.pain || []).concat(entry.todayPains || []).filter(Boolean));

    var weakHit = '';
    for (var i = 0; i < weak.length && !weakHit; i++) {
      for (var a = 0; a < DROP_CLEAR_DISGUISE.weakWords.length; a++) {
        if (weak[i].indexOf(DROP_CLEAR_DISGUISE.weakWords[a]) >= 0) { weakHit = weak[i]; break; }
      }
    }
    var word = '';
    for (var k = 0; k < DROP_CLEAR_DISGUISE.noteWords.length; k++) {
      if (noteText.indexOf(DROP_CLEAR_DISGUISE.noteWords[k]) >= 0) { word = DROP_CLEAR_DISGUISE.noteWords[k]; break; }
    }
    var doneHit = '';
    for (var d = 0; d < done.length && !doneHit; d++) {
      for (var e = 0; e < DROP_CLEAR_DISGUISE.doneWords.length; e++) {
        if (done[d].indexOf(DROP_CLEAR_DISGUISE.doneWords[e]) >= 0) { doneHit = DROP_CLEAR_DISGUISE.doneWords[e]; break; }
      }
    }
    var on = !!weakHit || !!word || !!doneHit;
    var level = weakHit ? 'weak' : (word ? 'note' : (doneHit ? 'train' : ''));

    var painHit = '';
    DROP_CLEAR_DISGUISE.painAreas.forEach(function (p) { if (!painHit && pains.indexOf(p) >= 0) painHit = p; });
    /* 2026-12-20 18:00 점검 — 무릎 통증이 있으면 하체 드릴을 쉬는 날인데도 전위 압박·앞뒤 이동
     * 드릴이 그대로 나갔습니다. 무릎 통증도 가드(제자리 폼 체크·이동 없음)로 묶습니다. */
    var kneePain = pains.indexOf('무릎') >= 0;
    var lowCond = cond != null && cond <= DROP_CLEAR_DISGUISE.condGuardMax;
    var guarded = !!painHit || kneePain || lowCond;

    if (!on) {
      return {
        on: false, level: '', title: '', label: '', minutes: 0, tier: tier, tierLabel: t.label,
        mode: mode, disciplineLabel: disciplineLabel, guarded: false,
        why: [], cue: [], drills: [], reason: '', advice: '', brief: '', short: '', line: '', guardLine: '',
        rehabLine: '', note: '', source: '', sourceShort: '', stats: DROP_CLEAR_DISGUISE_STATS
      };
    }

    var why = [];
    if (weakHit) why.push('약점 ' + weakHit);
    if (word) why.push('메모 ‘' + word + '’');
    if (doneHit) why.push('완료훈련 ' + doneHit);
    if (painHit) why.push(painHit + ' 통증');
    if (kneePain) why.push('무릎 통증');
    if (lowCond) why.push('컨디션 ' + cond);

    var line = '숙련 선수는 시선·고개보다 어깨·팔·라켓 움직임으로 구질을 읽었어요. 그래서 드롭과 클리어는 임팩트 직전까지 같은 폼을 유지하는 게 핵심입니다. ' +
      '두 구질은 단계별 시간과 팔꿈치·손목 각도 곡선이 비슷하고, 드롭은 클리어보다 타점을 살짝 앞에(85.6° vs 87.7°)·상체를 조금 더 기울여(80.7° vs 85.0°) 임팩트에서 감속과 각도로만 나눕니다. ' +
      '상위권 선수는 수직 중심 이동을 줄이고 라켓 헤드 속도를 끝까지 유지했어요.';
    var cue = [
      '① 드롭·클리어 모두 같은 백스윙·같은 팔꿈치 높이에서 시작하세요. 상대는 어깨와 라켓 모양을 보고 먼저 출발합니다.',
      '② 드롭은 타점을 살짝 앞에서(85.6° vs 87.7°) 잡고, 임팩트 순간 라켓을 감속해 각도로만 구질을 나누세요.',
      '③ 상체 기울기는 클리어 85.0° · 드롭 80.7° 차이 — 임팩트 전까지 똑같이 유지하고 마지막에만 조절합니다.',
      '④ 수직 중심 이동을 줄이고 라켓 헤드 속도를 끝까지 유지하면 상대가 임팩트 직전까지 구질을 읽지 못합니다.',
      mode === 'doubles'
        ? '⑤ 복식은 패스트드롭과 어택클리어를 섞어 전위 압박을 유지 — 드롭으로 상대를 앞으로 끌고, 클리어로 뒤로 밀어내는 왕복을 만드세요.'
        : '⑤ 단식은 하이클리어와 슬로우드롭의 깊이 차이로 상대를 앞뒤로 뛰게 만드세요 — 클리어는 백코트 라인까지, 드롭은 네트 앞까지.'
    ];
    if (guarded) {
      if (kneePain && !painHit) {
        cue.push('오늘은 무릎 통증이 있어 전위 압박·앞뒤 이동은 빼고 제자리에서 같은 폼 드릴만 강도를 ' +
          DROP_CLEAR_DISGUISE.guardSpeedPct + '%로 낮춥니다. 통증이 3/10을 넘으면 멈추세요.');
      } else {
        cue.push('오늘은 ' + (painHit ? painHit + ' 통증' : '컨디션 ' + cond) + '이 있어 풀파워 클리어와 오버헤드 스윙 횟수를 줄이고 강도를 ' +
          DROP_CLEAR_DISGUISE.guardSpeedPct + '%로 낮춥니다.' +
          (kneePain ? ' 무릎 통증도 있어 전위 압박·앞뒤 이동은 빼세요.' : '') + ' 통증이 3/10을 넘으면 멈추세요.');
      }
    }

    var d = t[mode];
    var drills;
    if (guarded) {
      var gd = kneePain ? DROP_CLEAR_DISGUISE.guardDrillsKnee[mode] : DROP_CLEAR_DISGUISE.guardDrills[mode];
      drills = [{ name: gd.name, sets: gd.sets[tier] || gd.sets.mid, how: gd.how }];
    } else {
      drills = d.drills.map(function (x) { return { name: x.name, sets: x.sets, how: x.how }; });
    }

    var trigger = level === 'weak' ? '오늘 약점으로 ‘' + weakHit + '’를 골랐어요.'
      : level === 'note' ? '오늘 메모에 ‘' + word + '’라고 적었어요.'
        : '오늘 완료훈련에 ‘' + doneHit + '’를 넣었어요.';
    var reason = trigger + ' ' + line;
    var guardLine = guarded
      ? (kneePain && !painHit
        ? '오늘은 무릎 통증이 있어 전위 압박·앞뒤 이동은 빼고 제자리에서 같은 폼 드릴만 강도를 ' +
          DROP_CLEAR_DISGUISE.guardSpeedPct + '%로 낮춥니다. ' + PAIN_RULE.stop
        : '오늘은 ' + (painHit ? painHit + ' 통증' : '컨디션 ' + cond) + '이라 풀파워 클리어·오버헤드 스윙 횟수를 줄이고 강도를 ' +
          DROP_CLEAR_DISGUISE.guardSpeedPct + '%로 낮춥니다.' + (painHit ? ' ' + PAIN_RULE.stop : '') +
          (kneePain ? ' 무릎 통증도 있어 전위 압박·앞뒤 이동은 빼세요.' : ''))
      : '';
    var advice = guarded
      ? '오늘은 ' + drills[0].name + ' ' + drills[0].sets + ' — 강도 ' + DROP_CLEAR_DISGUISE.guardSpeedPct + '%, 통증 3/10 넘으면 멈추기.'
      : d.advice;
    var brief = '드롭·클리어 위장 — ' + (guarded ? '강도 ' + DROP_CLEAR_DISGUISE.guardSpeedPct + '% · ' : '') +
      (mode === 'doubles' ? '패스트드롭·어택클리어 전위 압박' : '하이클리어·슬로우드롭 앞뒤 이동') +
      ' · ' + t.label + ' · ' + drills[0].sets + '.';

    return {
      on: true,
      level: level,
      title: DROP_CLEAR_DISGUISE.title,
      label: (mode === 'doubles' ? '패스트드롭 · 어택클리어 전위 압박' : '하이클리어 · 슬로우드롭 앞뒤 이동') + ' · 약 ' + minutes + '분',
      minutes: minutes,
      tier: tier,
      tierLabel: t.label,
      mode: mode,
      disciplineLabel: disciplineLabel,
      guarded: guarded,
      why: why,
      cue: cue,
      drills: drills,
      reason: reason,
      advice: advice,
      brief: brief,
      short: brief,
      line: d.line,
      guardLine: guardLine,
      rehabLine: guarded
        ? '드롭·클리어 위장 — 오늘은 강도 ' + DROP_CLEAR_DISGUISE.guardSpeedPct + '% 폼 체크 ' + drills[0].sets + '만.'
        : '드롭·클리어 위장 — ' + drills[0].name + ' ' + drills[0].sets + ' → ' + (mode === 'doubles' ? '패스트드롭·어택클리어 전위 압박.' : '하이클리어·슬로우드롭 앞뒤 이동.'),
      note: '논문들은 상급·엘리트 선수의 동작 분석이라 동호인 경기에서는 차이가 조금 다를 수 있어요. ' +
        '같은 폼을 유지해도 임팩트에서 무리하게 힘을 빼지 말고, 어깨·팔꿈치·손목·무릎이 아프면 강도를 낮추세요.',
      source: DROP_CLEAR_DISGUISE.source,
      sourceShort: DROP_CLEAR_DISGUISE.sourceShort,
      stats: DROP_CLEAR_DISGUISE_STATS
    };
  }

  /* ---------- 무릎 슬개건 · 착지 부하 관리 — 등척성 우선·착지 정렬·균형 (bm-v1.205.0) ----------
   * [COUP12] Couppé et al. (2012), Scandinavian Journal of Medicine & Science in Sports
   *   (DOI: 10.1111/sms.12023, PMID 23227947) — 엘리트 배드민턴 선수의 전방 런지 리드발
   *   슬개건병증군은 반대발·건강군보다 원위 슬개건 응력이 유의하게 높음(32 vs 21 MPa, p < 0.01).
   * [LIM18] Lim & Wong (2018), Physiotherapy Research International (DOI: 10.1002/pri.1721,
   *   PMID 29972281) — 시즌 중·급성 통증 완화에는 등척성 운동(Grade A), 장기 힘줄 기능 개선에는
   *   편심성·고부하 저속 운동(Grade B/C).
   * [BUR22] Burton (2022), Physical Therapy in Sport (DOI: 10.1016/j.ptsp.2022.03.002,
   *   PMID 35286941) — 25° 디클라인 원레그 스쿼트 및 단기 슬개건 스트랩 보조.
   * [THEO23] Theodorou et al. (2023), Archives of Orthopaedic and Trauma Surgery
   *   (DOI: 10.1007/s00402-023-04998-5, PMID 37542006) — 예방은 균형·고유수용감각 훈련 권장,
   *   증상 악화 중엔 과도한 예방적 편심 부하 지양.
   * 분기: 무릎·슬개건·대퇴사두·착지·런지 키워드나 무릎 통증 → 상세 안내 우선,
   *   일반 상태 → 주 2~3회 예방 루틴(등척성 월싯/레그익스텐션 45초 × 3~5세트·착지 정렬·고유수용감각).
   * 가드: 급성 붓기·열감·잠김·갑작스러운 극심한 통증, 또는 무릎 통증 심각 → 점프 스매시·깊은 런지
   *   즉시 중단 + 냉찜질·거상·정형외과 진료(guarded).
   * 시즌 중(컨디션 보통/훈련 강도 높음)엔 편심성 디클라인 스쿼트 대신 등척성 통증 완화 루틴 우선.
   * 같은 입력이면 항상 같은 결과(순수 함수). */
  var KNEE_PATELLAR = {
    title: '무릎 슬개건 · 착지 부하 관리',
    label: '주 2~3회 · 8분',
    minutes: 8,
    perWeekMin: 2, perWeekMax: 3, perWeekLabel: '주 2~3회',
    isoSec: 45, isoSetsMin: 3, isoSetsMax: 5,
    condGuardMax: 4,
    painSafeMax: 3,
    words: ['무릎', '슬개건', '슬개골', '대퇴사두', '착지', '런지'],
    acuteWords: ['붓기', '붓', '부었', '부어', '열감', '뜨거', '잠김', '잠겨', '잠긴', 'locking', '극심', '찌릿', '튀어나', '퍽'],
    severeWords: ['심한', '심하게', '심각', '못 걷', '못 디뎌', '체중을 못', '체중 못'],
    painAreas: ['무릎'],
    steps: [
      { name: '등척성 월싯 45초 × 3~5세트',
        how: '벽에 등과 엉덩이를 대고 무릎을 45~60도 굽혀 앉은 자세를 45초 버티기, 3~5세트입니다. 무릎이 아플 때 통증을 가라앉히는 등척성 운동으로 논문 근거가 가장 높아요(Grade A).' },
      { name: '등척성 레그익스텐션 45초 × 3~5세트',
        how: '의자에 앉아 무릎을 편 채로 45초 동안 힘을 유지합니다. 무릎을 완전히 펴지 않고 통증이 없는 범위에서 45초 × 3~5세트 하세요.' },
      { name: '착지 — 무릎 안쪽 무너짐 교정 8회 × 2세트',
        how: '제자리에서 낮게 점프해 착지할 때 무릎이 안쪽으로 모이지 않고 둘째발가락 방향으로 정렬되게 8회 × 2세트. 착지 후 1초 버티며 무릎을 살짝 굽힌 채 엉덩이로 충격을 흡수하세요.' },
      { name: '고유수용감각 밸런스 — 한 발 서기 30초 × 좌우 2회',
        how: '한 발로 서서 30초 버티기 좌우 2회. 논문은 예방을 위해 균형·고유수용감각 훈련을 권장했어요. 익숙해지면 눈을 감고 15초로 늘려 보세요.' }
    ],
    detailSteps: [
      { name: '등척성 월싯 45초 × 5세트 — 통증 완화 우선',
        how: '벽에 등을 대고 무릎을 45~60도 굽힌 자세로 45초 × 5세트. 시즌 중 통증에는 등척성 운동이 통증을 바로 가라앉히는 가장 근거 높은 방법이에요(Grade A).' },
      { name: '등척성 레그익스텐션 45초 × 5세트',
        how: '의자에 앉아 무릎을 편 채 45초 동안 힘을 유지하기 5세트. 통증이 없는 각도에서만 하고, 무릎을 끝까지 펴서 잠그지 마세요.' },
      { name: '25도 디클라인 원레그 스쿼트 15회 × 3세트 — 천천히 3초',
        how: '발뒤꿈치를 25도 높인 경사판에 걸치고 한 발로 천천히 내려갔다 올라오기 15회 × 3세트. 내려가는 3초를 세며 편심성으로 힘줄을 키우는 장기 운동이에요(Grade B/C). 통증이 3/10을 넘으면 하지 마세요.' },
      { name: '슬개건 스트랩 — 단기 보조',
        how: '슬개건 바로 아래에 스트랩을 감아 통증을 줄이는 단기 보조로 쓸 수 있어요. 통증이 가라앉으면 스트랩에 기대지 말고 등척성·착지 훈련으로 넘어가세요.' }
    ],
    detailStepsSeason: [
      { name: '등척성 월싯 45초 × 5세트 — 통증 완화 우선',
        how: '시즌 중에는 편심성 디클라인 스쿼트보다 등척성 운동이 먼저예요. 벽에 등을 대고 무릎을 45~60도 굽힌 자세로 45초 × 5세트, 통증이 가라앉을 때까지 반복합니다(Grade A).' },
      { name: '등척성 레그익스텐션 45초 × 5세트',
        how: '의자에 앉아 무릎을 편 채 45초 동안 힘을 유지하기 5세트. 통증이 없는 각도에서만 하고, 무릎을 끝까지 펴서 잠그지 마세요.' },
      { name: '슬개건 스트랩 — 단기 보조',
        how: '시즌 중 통증이 있을 때는 편심성 디클라인 스쿼트를 넣지 말고 등척성 통증 완화 루틴과 함께 슬개건 스트랩을 단기 보조로 쓰세요. 통증이 3/10을 넘으면 점프 스매시·깊은 런지를 멈춥니다.' }
    ],
    acuteSteps: [
      { name: '즉시 중단 — 점프 스매시·깊은 런지는 오늘 하지 않기',
        how: '붓기·열감·잠김·갑작스러운 극심한 통증이 있으면 오늘은 점프 스매시와 깊은 런지를 멈춥니다. 무릎을 짓누르거나 접었다 펴지 말고 편하게 두세요.' },
      { name: '냉찜질 — 10~15분씩 하루 2~3회',
        how: '얼음주머니를 수건에 싸서 무릎에 10~15분 올립니다. 피부에 직접 대지 말고, 1~2시간 간격을 두고 반복하세요.' },
      { name: '거상 — 무릎을 심장보다 높게',
        how: '눕거나 앉아서 무릎을 심장보다 높게 올려 붓기를 가라앉힙니다.' },
      { name: '정형외과 진료 — 붓기·잠김·열감 기준',
        how: '붓기가 크거나 무릎이 잠기거나(잠김) 열감이 있고 체중을 실을 수 없을 만큼 아프면 며칠 기다리지 말고 정형외과에서 확인을 받으세요. 통증이 3/10 이하로 내려오면 1단계 월싯부터 다시 시작합니다.' }
    ]
  };
  var KNEE_PATELLAR_STATS = {
    minutes: KNEE_PATELLAR.minutes,
    perWeekMin: KNEE_PATELLAR.perWeekMin,
    perWeekMax: KNEE_PATELLAR.perWeekMax,
    isoSec: KNEE_PATELLAR.isoSec,
    isoSetsMin: KNEE_PATELLAR.isoSetsMin,
    isoSetsMax: KNEE_PATELLAR.isoSetsMax,
    condGuardMax: KNEE_PATELLAR.condGuardMax,
    painSafeMax: KNEE_PATELLAR.painSafeMax,
    tendonStressPatellar: 32,
    tendonStressHealthy: 21,
    declineDeg: 25,
    declineReps: 15,
    declineSets: 3,
    steps: KNEE_PATELLAR.steps.length,
    detailSteps: KNEE_PATELLAR.detailSteps.length,
    detailStepsSeason: KNEE_PATELLAR.detailStepsSeason.length,
    acuteSteps: KNEE_PATELLAR.acuteSteps.length,
    doiCount: 4
  };
  KNEE_PATELLAR.source = 'Couppé et al., Scandinavian Journal of Medicine & Science in Sports 2012 (DOI: 10.1111/sms.12023, PMID 23227947) · ' +
    'Lim & Wong, Physiotherapy Research International 2018 (DOI: 10.1002/pri.1721, PMID 29972281) · ' +
    'Burton, Physical Therapy in Sport 2022 (DOI: 10.1016/j.ptsp.2022.03.002, PMID 35286941) · ' +
    'Theodorou et al., Archives of Orthopaedic and Trauma Surgery 2023 (DOI: 10.1007/s00402-023-04998-5, PMID 37542006)';
  KNEE_PATELLAR.sourceShort = '참고 논문 · Couppé 2012 SJMSS (런지 리드발 슬개건 응력 32 vs 21 MPa) · ' +
    'Lim & Wong 2018 (등척성 Grade A · 편심성 Grade B/C) · ' +
    'Burton 2022 (25° 디클라인 원레그 스쿼트 · 슬개건 스트랩) · ' +
    'Theodorou 2023 (예방 균형·고유수용감각, 악화 중 편심 부하 지양)';

  /* kneePatellarGuide(entry, profile)
   *   entry: { weakness, note, done, cond, intensity, pain, todayPains }
   *   → { on, level:'acute'|'pain'|'keyword'|'prevent', title, label, minutes, guarded, perWeekLabel,
   *       inSeason, why[], steps[], reason, advice, brief, short, line, guardLine, rehabLine, note,
   *       source, sourceShort, stats }
   * 일반 상태에서도 주 2~3회 예방 루틴 카드가 서고, 무릎·슬개건·대퇴사두·착지·런지 키워드나
   *   무릎 통증이 있으면 상세 안내를 우선합니다.
   * 급성 붓기·열감·잠김·갑작스러운 극심한 통증 또는 무릎 통증이 심각하면 점프 스매시·깊은 런지를
   *   즉시 중단하고 냉찜질·거상·정형외과 진료로 분기합니다(guarded). */
  function kneePatellarGuide(entry, profile) {
    entry = entry || {};
    var prof = guideProfileOf(profile);
    var weak = (entry.weakness || entry.weakSkills || []).filter(Boolean).map(String);
    var done = (entry.done || []).filter(Boolean).map(String);
    var noteText = String(entry.note != null ? entry.note : (entry.text || ''));
    var painAll = U.uniq((entry.pain || []).concat(entry.todayPains || []).filter(Boolean));
    var todayPains = (entry.todayPains || entry.pain || []).filter(Boolean);
    var cond = entry.cond == null || entry.cond === '' ? null : Number(entry.cond);
    var intensity = entry.intensity == null || entry.intensity === '' ? null : Number(entry.intensity);

    var todayKnee = todayPains.indexOf('무릎') >= 0;
    var pastKnee = painAll.indexOf('무릎') >= 0;

    var weakHit = '';
    for (var i = 0; i < weak.length && !weakHit; i++) {
      for (var a = 0; a < KNEE_PATELLAR.words.length; a++) {
        if (weak[i].indexOf(KNEE_PATELLAR.words[a]) >= 0) { weakHit = weak[i]; break; }
      }
    }
    var doneHit = '';
    for (var d = 0; d < done.length && !doneHit; d++) {
      for (var e = 0; e < KNEE_PATELLAR.words.length; e++) {
        if (done[d].indexOf(KNEE_PATELLAR.words[e]) >= 0) { doneHit = KNEE_PATELLAR.words[e]; break; }
      }
    }
    var noteWord = '';
    for (var k = 0; k < KNEE_PATELLAR.words.length; k++) {
      if (noteText.indexOf(KNEE_PATELLAR.words[k]) >= 0) { noteWord = KNEE_PATELLAR.words[k]; break; }
    }
    var acuteWord = '';
    for (var q = 0; q < KNEE_PATELLAR.acuteWords.length; q++) {
      if (noteText.indexOf(KNEE_PATELLAR.acuteWords[q]) >= 0) { acuteWord = KNEE_PATELLAR.acuteWords[q]; break; }
    }
    var severeWord = '';
    for (var z = 0; z < KNEE_PATELLAR.severeWords.length; z++) {
      if (noteText.indexOf(KNEE_PATELLAR.severeWords[z]) >= 0) { severeWord = KNEE_PATELLAR.severeWords[z]; break; }
    }

    var kneeContext = !!weakHit || !!doneHit || !!noteWord || !!pastKnee || !!todayKnee;
    var acute = (kneeContext && !!acuteWord) || (todayKnee && !!severeWord);
    var keywordHit = !acute && (!!weakHit || !!doneHit || !!noteWord || !!pastKnee);
    var on = true;   /* 일반 상태에서도 주 2~3회 예방 루틴 카드가 섭니다 */
    var level = acute ? 'acute' : (todayKnee ? 'pain' : (keywordHit ? 'keyword' : 'prevent'));
    var guarded = acute;
    var inSeason = (intensity != null && intensity >= 7) || (cond != null && cond >= 5 && cond <= 6);

    var why = [];
    if (todayKnee) why.push('오늘 무릎 통증');
    else if (pastKnee) why.push('최근 일지 무릎 통증');
    if (acuteWord) why.push('메모 ‘' + acuteWord + '’');
    if (severeWord) why.push('메모 ‘' + severeWord + '’');
    if (weakHit) why.push('약점 ' + weakHit);
    if (doneHit) why.push('완료훈련 ' + doneHit);
    if (noteWord && !acuteWord) why.push('메모 ‘' + noteWord + '’');
    if (cond != null && cond <= KNEE_PATELLAR.condGuardMax) why.push('컨디션 ' + cond);

    var line = '엘리트 배드민턴 선수의 전방 런지 리드발 슬개건병증군은 반대발·건강군보다 원위 슬개건 응력이 ' +
      KNEE_PATELLAR_STATS.tendonStressPatellar + ' vs ' + KNEE_PATELLAR_STATS.tendonStressHealthy +
      ' MPa로 유의하게 높았어요. 급성 통증 완화에는 등척성 운동이 가장 근거가 높고(Grade A), ' +
      '장기 힘줄 기능 개선에는 편심성·고부하 저속 운동(Grade B/C)을 씁니다. ' +
      '예방은 균형·고유수용감각 훈련과 착지 정렬이 핵심이에요.';

    if (acute) {
      var aSteps = KNEE_PATELLAR.acuteSteps.map(function (s) { return { name: s.name, how: s.how }; });
      var aTrigger = todayKnee ? '오늘 무릎을 아픈 부위로 남겼어요.'
        : '메모에 ‘' + (acuteWord || severeWord) + '’라고 적었어요.';
      var aReason = aTrigger + ' 붓기·열감·잠김·갑작스러운 극심한 통증이 있을 때는 훈련보다 무릎을 보호하는 게 먼저예요. ' +
        '점프 스매시·깊은 런지는 즉시 멈추고 냉찜질·거상으로 붓기를 가라앉힌 뒤, 붓기가 크거나 잠김·열감이 있으면 정형외과 진료를 받으세요.';
      return {
        on: true,
        level: level,
        title: KNEE_PATELLAR.title,
        label: '급성 무릎 — 점프 스매시·깊은 런지 중단 · 냉찜질·거상',
        minutes: 0,
        guarded: true,
        perWeekLabel: KNEE_PATELLAR.perWeekLabel,
        inSeason: inSeason,
        why: why,
        steps: aSteps,
        reason: aReason,
        advice: '오늘은 점프 스매시·깊은 런지를 멈추고 냉찜질 10~15분 + 거상. 붓기·잠김·열감이 있으면 정형외과 진료.',
        brief: '무릎 급성 — 점프 스매시·깊은 런지 중단, 냉찜질·거상·정형외과 진료.',
        short: '무릎 급성 — 점프 스매시·깊은 런지 중단, 냉찜질·거상·정형외과 진료.',
        line: line,
        guardLine: (todayKnee ? '오늘 무릎 통증' : '메모 ‘' + (acuteWord || severeWord) + '’') +
          '이 있어 오늘은 점프 스매시·깊은 런지를 즉시 중단합니다. ' + PAIN_RULE.stop +
          ' 냉찜질 10~15분·거상으로 붓기를 가라앉히고, 붓기·잠김·열감이 있으면 정형외과 진료를 받으세요.',
        rehabLine: '무릎 급성 — 오늘 점프 스매시·깊은 런지 중단, 냉찜질·거상, 붓기·잠김·열감 있으면 정형외과 진료.',
        note: '보호 단계에서는 무릎을 짓누르거나 접었다 펴지 말고 냉찜질·거상만 하세요. 통증이 ' + KNEE_PATELLAR.painSafeMax +
          '/10 이하로 내려오고 붓기가 가라앉으면 등척성 월싯 1단계부터 다시 시작합니다.',
        source: KNEE_PATELLAR.source,
        sourceShort: KNEE_PATELLAR.sourceShort,
        stats: KNEE_PATELLAR_STATS
      };
    }

    var detailed = level === 'pain' || level === 'keyword';
    var srcSteps;
    if (detailed) srcSteps = inSeason ? KNEE_PATELLAR.detailStepsSeason : KNEE_PATELLAR.detailSteps;
    else srcSteps = KNEE_PATELLAR.steps;
    var steps = srcSteps.map(function (s) { return { name: s.name, how: s.how }; });

    var trigger2 = todayKnee ? '오늘 무릎을 아픈 부위로 남겼어요.'
      : weakHit ? '오늘 약점으로 ‘' + weakHit + '’를 골랐어요.'
        : doneHit ? '오늘 완료훈련에 ‘' + doneHit + '’를 넣었어요.'
          : noteWord ? '오늘 메모에 ‘' + noteWord + '’라고 적었어요.'
            : pastKnee ? '최근 일지에서 무릎을 아픈 부위로 남겼어요.'
              : '오늘은 무릎·슬개건에 특별한 메모가 없어요.';
    var reason = detailed
      ? trigger2 + ' 한 번 아픈 슬개건은 전방 런지 리드발에 부하가 다시 몰리기 쉬워서, 등척성 운동으로 통증을 가라앉히고 착지 정렬·균형을 함께 채우는 게 먼저예요.'
      : trigger2 + ' 슬개건은 꾸준한 등척성 부하와 착지 정렬, 균형 훈련으로 미리 지켜 두는 게 좋아요.';
    var advice;
    if (level === 'pain') {
      advice = inSeason
        ? '시즌 중 무릎 통증 — 편심성 디클라인 스쿼트 대신 등척성 월싯 45초 × 5세트부터. 통증 3/10 넘으면 멈추기.'
        : '등척성 월싯 45초 × 5세트부터 — 통증 3/10 이하일 때만 천천히 25도 디클라인 원레그 스쿼트.';
    } else if (level === 'keyword') {
      advice = inSeason
        ? '시즌 중 — 등척성 월싯 45초 × 5세트부터, 편심성 디클라인 스쿼트는 통증이 가라앉은 뒤로.'
        : '등척성 월싯 45초 × 5세트부터 — 주 2~3회 · 8분, 착지 정렬·균형까지.';
    } else {
      advice = '주 2~3회 · 8분 — 등척성 월싯 45초 × 3~5세트부터. 착지 무릎 안쪽 무너짐 교정·한 발 서기까지.';
    }
    var brief = detailed
      ? '무릎 슬개건 — ' + (inSeason ? '시즌 중 등척성 우선 · ' : '') + steps[0].name + ' · ' + steps.length + '단계.'
      : '무릎 슬개건 — 주 ' + KNEE_PATELLAR.perWeekMin + '~' + KNEE_PATELLAR.perWeekMax +
        '회 ' + KNEE_PATELLAR.minutes + '분 예방 루틴(등척성 월싯 45초 × 3~5세트·착지 정렬·균형).';
    var label = detailed
      ? (inSeason ? '시즌 중 등척성 우선 · 약 ' + KNEE_PATELLAR.minutes + '분' : '상세 안내 · 약 ' + KNEE_PATELLAR.minutes + '분')
      : KNEE_PATELLAR.label;

    return {
      on: true,
      level: level,
      title: KNEE_PATELLAR.title,
      label: label,
      minutes: KNEE_PATELLAR.minutes,
      guarded: false,
      perWeekLabel: KNEE_PATELLAR.perWeekLabel,
      inSeason: inSeason,
      why: why,
      steps: steps,
      reason: reason,
      advice: advice,
      brief: brief,
      short: brief,
      line: line,
      guardLine: '',
      rehabLine: detailed
        ? '무릎 슬개건 — ' + steps[0].name + '부터 · ' + steps.length + '단계' + (inSeason ? ' (시즌 중 등척성 우선).' : '.')
        : '무릎 슬개건 — 주 ' + KNEE_PATELLAR.perWeekMin + '~' + KNEE_PATELLAR.perWeekMax +
          '회 ' + KNEE_PATELLAR.minutes + '분 예방 루틴(등척성 월싯 45초 × 3~5세트).',
      note: '논문들은 주 2~3회 이상, 통증이 없는 범위에서 진행하도록 적용했습니다. ' +
        '점프 스매시 후 착지에서 무릎 안쪽으로 무너지지 않게 정렬을 먼저 보고, 통증이 ' + KNEE_PATELLAR.painSafeMax +
        '/10을 넘거나 붓기·잠김·열감이 있으면 훈련하지 말고 진료를 먼저 받으세요.',
      source: KNEE_PATELLAR.source,
      sourceShort: KNEE_PATELLAR.sourceShort,
      stats: KNEE_PATELLAR_STATS
    };
  }

  /* ---------- 스매시 수비 · 블로킹 & 리프트 — 급수 3단계 × 단식/복식 (bm-v1.210.0) ----------
   * [KIM14] Kim, Kim & Lee (2014), Journal of Sport and Leisure Studies
   *   (DOI: 10.51979/kssls.2014.08.57.913) — 숙련자 vs 비숙련자 백핸드 스매시 리시브:
   *   숙련자가 전체 소요 시간 0.11초 단축, 팔꿈치 각속도 2배 빠름, 몸통 숙임 9.03° vs 5.2°.
   * [GIZ15] El-Gizawy & Akl (2015), Journal of Sports Research
   *   (DOI: 10.18488/journal.90/2014.1.3/90.3.49.56) — 런던 올림픽 스매시 230개 분석:
   *   일반 115.16ms vs 팔 기만 174.29ms vs 복합 기만 281.16ms → 셔틀만 보지 말고
   *   상대 라켓·손목·몸통 각도를 함께 읽기.
   * [PHO15] Phomsoupha & Laffaye (2015), Sports Medicine (PMID 25549780) — 배드민턴 스매시
   *   동작·경기 특성 총론.
   * 분기: 급수 3단계(초심~D조 낮은 스탠스+라켓 가슴 높이 전방 고정 정면 블로킹 /
   *   C~B조 백핸드 그립 전환+짧은 블로킹·긴 리프트 선택 10구 중 8구 리턴 /
   *   A조~자강·선수부 40ms 조기 큐 읽기+직선·대각 방향 전환) × 단식(깊은 리프트로 시간 벌기) /
   *   복식(네트 앞 짧은 블로킹·플랫 드라이브 반격).
   * 가드: 컨디션 4 이하 또는 어깨·팔꿈치·손목·무릎·발목 통증 → 강한 드라이브 반격·깊은 런지 수비
   *   대신 제자리 가벼운 블로킹·볼륨 축소(60%, guarded).
   * 노출: 약점·메모·훈련계획(plan)에 수비·리시브·블로킹·블록·리프트·스매시 키워드가 있으면
   *   weak/note/plan 단계, 없어도 오늘 일지 기본 접힘 카드(base)로 열람 가능.
   * 같은 입력이면 항상 같은 결과(순수 함수). */
  var SMASH_DEFENSE = {
    title: '스매시 수비 · 블로킹 & 리프트',
    minutes: { singles: 10, doubles: 8 },
    guardMinutes: { singles: 6, doubles: 5 },
    weakWords: ['수비', '리시브', '블로킹', '블록', '리프트', '스매시'],
    noteWords: ['수비', '리시브', '블로킹', '블록', '리프트', '스매시'],
    planWords: ['수비', '리시브', '블로킹', '블록', '리프트', '스매시'],
    doublesWords: ['복식', '혼복', '혼합', 'doubles'],
    singlesWords: ['단식', 'singles'],
    painAreas: ['어깨', '팔꿈치', '손목', '무릎', '발목', '아킬레스건', '종아리', '허벅지', '고관절'],
    condGuardMax: 4,
    guardSpeedPct: 60,
    returnGoal: 8,
    cueLeadMs: 40,
    tiers: {
      low: {
        label: '초심~D조',
        doubles: {
          sets: '8개 × 2세트',
          line: '초심~D조 복식은 낮은 스탠스로 무릎을 굽히고 라켓을 가슴 높이 앞에 고정한 채 정면 수비 블로킹 위주로 — 8개 × 2세트.',
          advice: '낮은 스탠스 + 라켓 가슴 높이 앞 고정 → 정면 블로킹 8개 × 2세트.',
          drills: [
            { name: '낮은 스탠스 정면 블로킹 — 벽치기', sets: '8개 × 2세트',
              how: '무릎을 굽혀 낮게 서서 라켓을 가슴 높이 앞에 고정하고, 벽에 대고 정면으로 가볍게 블로킹 8개 × 2세트. 라켓을 뒤로 빼지 말고 셔틀을 맞아 튕겨 보내는 느낌으로 하세요.' },
            { name: '파트너 스매시 정면 블로킹', sets: '8개 × 2세트',
              how: '파트너가 가볍게 내려 주는 스매시를 정면으로 받아 블로킹 8개 × 2세트. 발을 어깨너비로 벌리고 무게중심을 낮게 두며, 공이 오는 방향으로 라켓면만 먼저 맞춰 두세요.' }
          ]
        },
        singles: {
          sets: '10개 × 2세트',
          line: '초심~D조 단식은 낮은 스탠스에서 라켓을 가슴 높이 앞에 고정하고 정면 블로킹 10개 × 2세트 — 먼저 정면으로 공을 넘기는 감각부터.',
          advice: '낮은 스탠스 + 라켓 가슴 높이 앞 고정 → 정면 블로킹 10개 × 2세트.',
          drills: [
            { name: '낮은 스탠스 정면 블로킹 — 벽치기', sets: '10개 × 2세트',
              how: '무릎을 굽혀 낮게 서서 라켓을 가슴 높이 앞에 고정하고, 벽에 대고 정면 블로킹 10개 × 2세트. 셔틀을 강하게 치려 하지 말고 라켓면에 맞춰 가볍게 넘기세요.' },
            { name: '파트너 스매시 정면 블로킹 → 제자리', sets: '10개 × 2세트',
              how: '파트너의 가벼운 스매시를 정면으로 블로킹 10개 × 2세트. 치고 나서 바로 제자리로 돌아와 낮은 자세를 유지하세요.' }
          ]
        }
      },
      mid: {
        label: 'C~B조',
        doubles: {
          sets: '10개 × 3세트',
          line: 'C~B조 복식은 백핸드 그립으로 빠르게 전환해 짧은 블로킹과 긴 리프트를 섞고, 10구 중 8구 리턴을 목표로 — 10개 × 3세트.',
          advice: '백핸드 그립 전환 + 짧은 블로킹/긴 리프트 선택 10개 × 3세트 — 10구 중 8구 리턴.',
          drills: [
            { name: '백핸드 그립 전환 — 짧은 블로킹·긴 리프트 번갈아', sets: '10개 × 3세트',
              how: '파트너가 내려 주는 스매시를 백핸드 그립으로 받아 짧은 블로킹 5개, 긴 리프트 5개를 번갈아 칩니다. 그립은 라켓을 크게 돌리지 말고 엄지로 밀어 빠르게 바꾸세요.' },
            { name: '네트 앞 짧은 블로킹 → 플랫 드라이브 반격', sets: '10구 × 3세트',
              how: '짧은 블로킹으로 상대 전위를 끌어낸 뒤 바로 플랫 드라이브로 반격하는 연결 10구 × 3세트. 10구 중 8구를 넘겨 리턴하는 것이 목표입니다.' }
          ]
        },
        singles: {
          sets: '12개 × 3세트',
          line: 'C~B조 단식은 백핸드 그립 전환 후 긴 리프트로 시간을 벌어 깊게 보내고, 10구 중 8구 리턴을 목표로 — 12개 × 3세트.',
          advice: '백핸드 그립 전환 → 긴 리프트로 깊게 12개 × 3세트 — 10구 중 8구 리턴.',
          drills: [
            { name: '백핸드 그립 전환 — 긴 리프트 12개', sets: '12개 × 3세트',
              how: '파트너의 스매시를 백핸드 그립으로 받아 상대 백코트 라인까지 긴 리프트 12개 × 3세트. 라켓면을 살짝 열어 깊게 보내세요.' },
            { name: '긴 리프트 → 중앙 복귀 12구', sets: '12구 × 3세트',
              how: '스매시를 긴 리프트로 넘긴 뒤 바로 중앙으로 복귀하고 다음 공을 정면 블로킹으로 받는 12구 × 3세트. 10구 중 8구를 넘기면 성공입니다.' }
          ]
        }
      },
      high: {
        label: 'A조~자강·선수부',
        doubles: {
          sets: '12구 × 3세트',
          line: 'A조~자강·선수부 복식은 상대 타구 전 라켓면·몸통을 40ms 먼저 읽고, 직선/대각으로 방향을 바꿔 짧은 블로킹·플랫 드라이브로 반격 — 12구 × 3세트.',
          advice: '40ms 조기 큐 읽기 + 직선/대각 방향 전환 12구 × 3세트.',
          drills: [
            { name: '40ms 조기 큐 — 라켓면·몸통 보고 방향 예측', sets: '12구 × 3세트',
              how: '파트너가 치기 전 라켓면과 몸통을 보며 스매시 방향을 먼저 읽고, 공이 날아오기 40ms 앞서 스텝을 시작하는 연습 12구 × 3세트. 셔틀만 보지 말고 상대의 라켓·손목·몸통 각도를 함께 보세요.' },
            { name: '직선/대각 방향 전환 — 짧은 블로킹·플랫 드라이브', sets: '12구 × 3세트',
              how: '상대 스매시를 직선·대각으로 번갈아 블로킹하고, 높게 뜨면 플랫 드라이브로 반격하는 12구 × 3세트. 짧은 블로킹과 플랫 드라이브를 같은 준비 자세에서 섞으세요.' }
          ]
        },
        singles: {
          sets: '12구 × 3세트',
          line: 'A조~자강·선수부 단식은 40ms 조기 큐로 라켓면·몸통을 먼저 읽고, 깊은 리프트로 시간을 번 뒤 직선/대각 방향 전환으로 반격 — 12구 × 3세트.',
          advice: '40ms 조기 큐 읽기 → 깊은 리프트 → 직선/대각 전환 12구 × 3세트.',
          drills: [
            { name: '40ms 조기 큐 — 깊은 리프트 12구', sets: '12구 × 3세트',
              how: '파트너가 스매시를 치기 전 라켓면·몸통을 보고 40ms 먼저 스텝을 시작해 깊은 리프트로 넘기는 12구 × 3세트. 공이 오기 전에 몸이 이미 준비되어 있어야 합니다.' },
            { name: '깊은 리프트 → 직선/대각 전환 12구', sets: '12구 × 3세트',
              how: '깊은 리프트로 상대를 뒤로 밀어 둔 뒤 다음 스매시를 직선·대각으로 방향을 바꿔 받아내는 12구 × 3세트. 방향 전환은 스텝과 라켓면을 함께 미리 준비하세요.' }
          ]
        }
      }
    },
    guardDrills: {
      doubles: {
        name: '제자리 가벼운 블로킹만 (강도 60% · 이동 없음)',
        sets: { low: '6개 × 1세트', mid: '8개 × 1세트', high: '10개 × 1세트' },
        how: '컨디션이 낮거나 어깨·팔꿈치·손목·무릎·발목이 아픈 날은 강한 드라이브 반격과 깊은 런지 수비는 빼고, 제자리에서 라켓을 가슴 높이 앞에 둔 가벼운 블로킹만 강도 60%로 합니다. 통증이 3/10을 넘으면 그 자리에서 멈추세요.'
      },
      singles: {
        name: '제자리 가벼운 블로킹만 (강도 60% · 이동 없음)',
        sets: { low: '6개 × 1세트', mid: '8개 × 1세트', high: '10개 × 1세트' },
        how: '컨디션이 낮거나 어깨·팔꿈치·손목·무릎·발목이 아픈 날은 강한 드라이브 반격과 깊은 런지 수비는 빼고, 제자리에서 라켓을 가슴 높이 앞에 둔 가벼운 블로킹만 강도 60%로 합니다. 통증이 3/10을 넘으면 그 자리에서 멈추세요.'
      }
    }
  };
  var SMASH_DEFENSE_STATS = {
    minutesSingles: SMASH_DEFENSE.minutes.singles,
    minutesDoubles: SMASH_DEFENSE.minutes.doubles,
    guardMinutesSingles: SMASH_DEFENSE.guardMinutes.singles,
    guardMinutesDoubles: SMASH_DEFENSE.guardMinutes.doubles,
    condGuardMax: SMASH_DEFENSE.condGuardMax,
    guardSpeedPct: SMASH_DEFENSE.guardSpeedPct,
    returnGoal: SMASH_DEFENSE.returnGoal,
    cueLeadMs: SMASH_DEFENSE.cueLeadMs,
    timeSavedSec: 0.11,
    elbowVelRatio: 2,
    trunkSkilledDeg: 9.03,
    trunkNoviceDeg: 5.2,
    normalMs: 115.16,
    armDeceiveMs: 174.29,
    compoundDeceiveMs: 281.16,
    smashesAnalyzed: 230,
    tiers: 3, disciplines: 2, doiCount: 2, pmidCount: 1
  };
  SMASH_DEFENSE.source = 'Kim, Kim & Lee, Journal of Sport and Leisure Studies 2014 (DOI: 10.51979/kssls.2014.08.57.913) · ' +
    'El-Gizawy & Akl, Journal of Sports Research 2015 (DOI: 10.18488/journal.90/2014.1.3/90.3.49.56) · ' +
    'Phomsoupha & Laffaye, Sports Medicine 2015 (PMID 25549780)';
  SMASH_DEFENSE.sourceShort = '참고 논문 · Kim, Kim & Lee 2014 한국스포츠레저학회지 (백핸드 스매시 리시브 0.11초↓·팔꿈치 각속도 2배) · ' +
    'El-Gizawy & Akl 2015 Journal of Sports Research (일반 115.16ms vs 복합 기만 281.16ms) · ' +
    'Phomsoupha & Laffaye 2015 Sports Medicine (스매시 동작·경기 특성)';

  /* 급수 → 스매시 수비 단계 (low 초심~D조 / mid C~B조 / high A조~자강·선수부) */
  function smashDefenseTierOf(level) {
    var tier = GRADE_TIER[gradeOf(level)];
    if (tier == null || tier < 0) return 'mid';
    if (tier <= 1) return 'low';
    if (tier <= 3) return 'mid';
    return 'high';
  }

  /* 종목 문자열 → 'doubles' | 'singles' */
  function smashDefenseModeOf(discipline) {
    var s = String(discipline || '').toLowerCase();
    if (s.indexOf('단식') >= 0 || s.indexOf('single') >= 0) return 'singles';
    for (var i = 0; i < SMASH_DEFENSE.doublesWords.length; i++) {
      if (s.indexOf(String(SMASH_DEFENSE.doublesWords[i]).toLowerCase()) >= 0) return 'doubles';
    }
    return 'singles';
  }

  /* smashDefenseGuide(entry, profile)
   *   entry: { weakness, note, plan, done, cond, intensity, pain, todayPains }
   *   profile: { level, discipline } (급수 문자열 하나만 넘겨도 됨)
   *   → { on, level:'weak'|'note'|'plan'|'base', title, label, minutes, tier, tierLabel, mode,
   *       disciplineLabel, guarded, why[], cue[], drills[], reason, advice, brief, short, line, guardLine,
   *       rehabLine, note, source, sourceShort, stats }
   * 약점·메모·훈련계획에 수비·리시브·블로킹·블록·리프트·스매시 키워드가 있으면 weak/note/plan,
   * 없어도 기본 접힘 카드(base)로 오늘 일지에서 열람할 수 있습니다.
   * 컨디션 4 이하 또는 어깨·팔꿈치·손목·무릎·발목 통증이면 강한 드라이브 반격·깊은 런지 수비를
   * 빼고 제자리 가벼운 블로킹·볼륨 축소(강도 60%)로 제한합니다(guarded). */
  function smashDefenseGuide(entry, profile) {
    entry = entry || {};
    var prof = guideProfileOf(profile);
    var tier = smashDefenseTierOf(prof.level);
    var t = SMASH_DEFENSE.tiers[tier];
    var weakSrc = entry.todayWeak != null ? entry.todayWeak : (entry.weakness || entry.weakSkills || []);
    var weak = weakSrc.filter(Boolean).map(String);
    var noteText = String(entry.note != null ? entry.note : (entry.text || ''));
    var planText = String(entry.plan != null ? entry.plan
      : (entry.trainingPlan != null ? entry.trainingPlan : (entry.trainPlan || '')));
    var cond = entry.cond == null || entry.cond === '' ? null : Number(entry.cond);
    var discipline = String(prof.discipline || entry.discipline || '');
    var mode = smashDefenseModeOf(discipline);
    var disciplineLabel = mode === 'doubles' ? '복식' : '단식';
    var minutes = SMASH_DEFENSE.minutes[mode];
    var pains = U.uniq((entry.pain || []).concat(entry.todayPains || []).filter(Boolean));
    var todayPains = (entry.todayPains || entry.pain || []).filter(Boolean);

    var weakHit = '';
    for (var i = 0; i < weak.length && !weakHit; i++) {
      for (var a = 0; a < SMASH_DEFENSE.weakWords.length; a++) {
        if (weak[i].indexOf(SMASH_DEFENSE.weakWords[a]) >= 0) { weakHit = weak[i]; break; }
      }
    }
    var word = '';
    for (var k = 0; k < SMASH_DEFENSE.noteWords.length; k++) {
      if (noteText.indexOf(SMASH_DEFENSE.noteWords[k]) >= 0) { word = SMASH_DEFENSE.noteWords[k]; break; }
    }
    var planWord = '';
    for (var pk = 0; pk < SMASH_DEFENSE.planWords.length; pk++) {
      if (planText.indexOf(SMASH_DEFENSE.planWords[pk]) >= 0) { planWord = SMASH_DEFENSE.planWords[pk]; break; }
    }
    var level = weakHit ? 'weak' : (word ? 'note' : (planWord ? 'plan' : 'base'));
    var on = true;   /* 기본 접힘 카드(base)로 오늘 일지에서 언제나 열람 가능 */

    var todayPain = '';
    SMASH_DEFENSE.painAreas.forEach(function (p) { if (!todayPain && todayPains.indexOf(p) >= 0) todayPain = p; });
    var pastPain = '';
    SMASH_DEFENSE.painAreas.forEach(function (p) { if (!pastPain && pains.indexOf(p) >= 0) pastPain = p; });
    var notePain = '';
    if (noteText) {
      for (var pa = 0; pa < SMASH_DEFENSE.painAreas.length && !notePain; pa++) {
        var area = SMASH_DEFENSE.painAreas[pa];
        var areaAt = noteText.indexOf(area);
        if (areaAt >= 0) {
          var around = noteText.slice(areaAt, areaAt + area.length + 6);
          if (/통증|아프|아파|아픈|뻐근|당김|당겨|쑤시/.test(around)) notePain = area;
        }
      }
    }
    var painHit = todayPain || notePain || pastPain;
    var lowCond = cond != null && cond <= SMASH_DEFENSE.condGuardMax;
    var guarded = !!painHit || lowCond;

    var why = [];
    if (weakHit) why.push('약점 ' + weakHit);
    if (word) why.push('메모 ‘' + word + '’');
    if (planWord) why.push('훈련계획 ‘' + planWord + '’');
    if (painHit) why.push(painHit + ' 통증');
    if (lowCond) why.push('컨디션 ' + cond);

    var line = '숙련자는 비숙련자보다 백핸드 스매시 리시브 전체 시간이 0.11초 짧고 팔꿈치 각속도가 2배 빨랐으며, 몸통을 9.03° vs 5.2° 더 숙였습니다. ' +
      '런던 올림픽 스매시 230개를 분석한 결과 일반 스매시는 115.16ms, 팔 기만은 174.29ms, 복합 기만은 281.16ms로 공이 나오기까지 준비 동작이 길수록 늦게 출발합니다. ' +
      '셔틀만 보지 말고 상대 라켓·손목·몸통 각도를 함께 읽으세요.';
    var cue = [
      '① 상대가 스매시를 치기 전 라켓면·손목·몸통 각도를 함께 보세요 — 일반 115.16ms vs 팔 기만 174.29ms vs 복합 기만 281.16ms.',
      '② 백스윙을 작게 가져가고 팔꿈치를 먼저 움직이세요 — 숙련자는 리시브 시간을 0.11초 줄이고 팔꿈치 각속도를 2배 빠르게 씁니다.',
      '③ 상체를 살짝 숙이고 시선을 고정하세요 — 몸통 숙임 9.03° vs 5.2°.',
      '④ 낮은 스탠스 + 라켓 가슴 높이 앞 고정이 기본 — 라켓면을 미리 맞춰 두면 반응이 빨라집니다.',
      tier === 'low' ? '⑤ 초심~D조는 정면 블로킹 위주로 — 무릎을 굽혀 낮게 서서 라켓을 가슴 높이 앞에 고정하고 정면으로 넘기세요.'
        : tier === 'mid' ? '⑤ C~B조는 백핸드 그립으로 빠르게 전환해 짧은 블로킹과 긴 리프트를 선택하고, 10구 중 ' + SMASH_DEFENSE.returnGoal + '구 리턴을 목표로 하세요.'
          : '⑤ A조~자강·선수부는 상대 타구 전 라켓면·몸통을 ' + SMASH_DEFENSE.cueLeadMs + 'ms 먼저 읽고 직선/대각으로 방향을 전환하세요.',
      mode === 'doubles' ? '⑥ 복식은 네트 앞 짧은 블로킹·플랫 드라이브 반격을 먼저 — 상대 전위를 앞으로 끌어내고 플랫 드라이브로 반격하세요.'
        : '⑥ 단식은 깊은 리프트로 시간을 버는 게 먼저 — 상대 백코트 라인까지 깊게 보내 중앙 복귀할 시간을 만드세요.'
    ];
    if (guarded) {
      cue.push('오늘은 ' + (painHit ? painHit + ' 통증' : '컨디션 ' + cond) + '이 있어 강한 드라이브 반격과 깊은 런지 수비는 빼고, 제자리에서 가벼운 블로킹 위주로 강도를 ' +
        SMASH_DEFENSE.guardSpeedPct + '%로 낮춥니다.' + (painHit ? ' ' + PAIN_RULE.stop : '') + ' 통증이 3/10을 넘으면 멈추세요.');
    }

    var d = t[mode];
    var drills, advice, label;
    if (guarded) {
      var gd = SMASH_DEFENSE.guardDrills[mode];
      drills = [{ name: gd.name, sets: gd.sets[tier] || gd.sets.mid, how: gd.how }];
      minutes = SMASH_DEFENSE.guardMinutes[mode];
      advice = '오늘은 ' + drills[0].name + ' ' + drills[0].sets + ' — 제자리 가벼운 블로킹, 통증 3/10 넘으면 멈추기.';
      label = '가드 · 제자리 블로킹 · 약 ' + minutes + '분';
    } else {
      drills = d.drills.map(function (x) { return { name: x.name, sets: x.sets, how: x.how }; });
      advice = d.advice;
      label = (mode === 'doubles' ? '짧은 블로킹 · 플랫 드라이브 반격' : '깊은 리프트로 시간 벌기') + ' · 약 ' + minutes + '분';
    }

    var trigger = level === 'weak' ? '오늘 약점으로 ‘' + weakHit + '’를 골랐어요.'
      : level === 'note' ? '오늘 메모에 ‘' + word + '’라고 적었어요.'
        : level === 'plan' ? '오늘 훈련계획에 ‘' + planWord + '’가 들어 있어요.'
          : '오늘은 수비·스매시 메모가 없어 기본 수비 가이드로 보여요.';
    var reason = trigger + ' ' + line;
    var guardLine = guarded
      ? '오늘은 ' + (painHit ? painHit + ' 통증' : '컨디션 ' + cond) + '이 있어 강한 드라이브 반격·깊은 런지 수비는 빼고 제자리 가벼운 블로킹 위주로 강도를 ' +
        SMASH_DEFENSE.guardSpeedPct + '%로 낮춥니다.' + (painHit ? ' ' + PAIN_RULE.stop : '')
      : '';
    var brief = '스매시 수비 — ' + (guarded ? '강도 ' + SMASH_DEFENSE.guardSpeedPct + '% · 제자리 블로킹 · ' : '') +
      (mode === 'doubles' ? '짧은 블로킹·플랫 드라이브 반격' : '깊은 리프트로 시간 벌기') +
      ' · ' + t.label + ' · ' + drills[0].sets + '.';

    return {
      on: true,
      level: level,
      title: SMASH_DEFENSE.title,
      label: label,
      minutes: minutes,
      tier: tier,
      tierLabel: t.label,
      mode: mode,
      disciplineLabel: disciplineLabel,
      guarded: guarded,
      why: why,
      cue: cue,
      drills: drills,
      reason: reason,
      advice: advice,
      brief: brief,
      short: brief,
      line: guarded
        ? '오늘은 제자리 가벼운 블로킹으로 볼륨을 줄입니다 — 강한 드라이브 반격·깊은 런지 수비는 쉬고, 라켓을 가슴 높이 앞에 고정한 낮은 스탠스를 유지하세요.'
        : d.line,
      guardLine: guardLine,
      rehabLine: guarded
        ? '스매시 수비 — 오늘은 강도 ' + SMASH_DEFENSE.guardSpeedPct + '% 제자리 가벼운 블로킹 ' + drills[0].sets + '만.'
        : '스매시 수비 — ' + drills[0].name + ' ' + drills[0].sets + ' → ' + (mode === 'doubles' ? '짧은 블로킹·플랫 드라이브 반격.' : '깊은 리프트로 시간 벌기.'),
      note: '논문들은 엘리트·숙련 선수의 동작 분석이라 동호인 경기에서는 수치가 조금 다를 수 있어요. ' +
        '라켓을 가슴 높이 앞에 두고 무릎을 굽힌 낮은 자세를 유지하되, 어깨·팔꿈치·손목·무릎·발목이 아프면 강도를 낮추고 통증이 3/10을 넘으면 멈추세요.',
      source: SMASH_DEFENSE.source,
      sourceShort: SMASH_DEFENSE.sourceShort,
      stats: SMASH_DEFENSE_STATS
    };
  }

  /* ---------- 고관절 · 내전근 런지 보호 — 예방·상세·통증·급성 4분기 (bm-v1.210.0) ----------
   * [QUI24] Quintana-Cepedal et al. (2024), British Journal of Sports Medicine
   *   (DOI: 10.1136/bjsports-2024-108836, PMID 39532315) — 13개 전향적 코호트 메타분석:
   *   내전근 근력 약화가 사타구니 통증(SMD=-0.50)·훈련 결장 부상(SMD=-0.68)과 유의한 중등도 연관.
   *   외전근·내외전 비율 자체는 유의하지 않음.
   * [PEN25] Pengked et al. (2025), European Journal of General Medicine
   *   (DOI: 10.29333/ejgm/15917) — 배드민턴 런지 피로가 고관절·발목 가동범위를 줄여
   *   내전근·외전근 부상 위험 증가. 스텝인 런지와 충분한 고관절 굴곡 착지로 부하 분산.
   * [SHO21] Short, MacDonald & Strack (2021), PMC7872466 — 부하 오류 방지 +
   *   전신 신경근·단계적 근력 훈련 병행.
   * [CHA17] Charlton et al. (2017), PMID 28497284 — 외부 부하 포함 운동치료의
   *   증상 완화·복귀·재발 방지 효과.
   * 분기: prevent(일반 예방 주 2~3회 8분) / detail(고관절·사타구니·내전근·서혜부·허벅지 안쪽·
   *   가랑이 키워드 4단계 상세) / pain(guarded, 통증·뻐근·당김 — 깊은 전위·대각 런지·사이드 셔틀
   *   과신전 제한, 통증 없는 등척성 스쿼즈 위주) / acute(guarded, 급성 파열 의심 — 즉시 중단·
   *   냉찜질·압박·거상·정형외과 진료).
   * 같은 입력이면 항상 같은 결과(순수 함수). */
  var HIP_GROIN_ADDUCTOR = {
    title: '고관절 · 내전근 런지 보호',
    label: '예방 루틴 · 주 2~3회 8분',
    minutes: 8,
    painMinutes: 6,
    perWeekMin: 2, perWeekMax: 3, perWeekLabel: '주 2~3회',
    painSafeMax: 3,
    words: ['고관절', '사타구니', '내전근', '서혜부', '허벅지 안쪽', '허벅지안쪽', '가랑이'],
    acuteWords: ['뚝', '찢어짐', '찢어', '찢김', '갑작스런 날카로운', '갑자기 날카로운', '날카로운 통증', '붓기', '붓', '부었', '부어', '멍', '걷기 불편', '걷기 힘들', '걸을 수 없'],
    painWords: ['통증', '뻐근', '당김', '당겨', '아파', '아프'],
    steps: [
      { name: '무릎 사이 볼·쿠션 등척성 스쿼즈 10초 × 10회 × 2세트',
        how: '무릎 사이에 볼이나 쿠션을 끼우고 10초 동안 힘껏 쥐었다 놓기 10회 × 2세트. 허벅지 안쪽(내전근)에 힘을 주는 가장 기본 등척성 운동이에요.' },
      { name: '사이드 플랭크 20~30초 × 좌우 2세트',
        how: '옆으로 누워 팔꿈치로 바닥을 짚고 몸을 일직선으로 들어 20~30초 버티기, 좌우 2세트. 허리가 꺾이지 않게 배에 힘을 주세요.' },
      { name: '코펜하겐 사이드 플랭크 — 단계별 10초 × 좌우 2세트',
        how: '벤치나 의자에 발목 안쪽을 걸고 사이드 플랭크로 버티기. 처음엔 무릎을 굽힌 짧은 레버 10초, 익숙해지면 다리를 편 긴 레버 10초로 늘려 좌우 2세트 하세요.' },
      { name: '스텝인 런지 정렬 8회 × 좌우 2세트',
        how: '앞발을 먼저 내디디며(스텝인) 런지로 내려가 앞무릎이 발끝 방향을 따라가게 정렬하고, 고관절을 충분히 굽혀 착지한 뒤 일어나기 8회 × 좌우 2세트.' }
    ],
    detailSteps: [
      { name: '무릎 사이 볼 등척성 스쿼즈 10초 × 12회 × 2세트',
        how: '무릎 사이에 볼이나 쿠션을 끼우고 10초 동안 힘껏 쥐었다 놓기 12회 × 2세트. 통증이 3/10을 넘지 않는 범위에서 허벅지 안쪽에 힘을 주세요.' },
      { name: '코펜하겐 단계별 — 짧은 레버 15초 → 긴 레버 10초 × 좌우 2세트',
        how: '벤치에 발목 안쪽을 걸고 사이드 플랭크로 버티기. 무릎을 굽힌 짧은 레버 15초부터 시작해 익숙해지면 다리를 편 긴 레버 10초로 늘려 좌우 2세트 하세요.' },
      { name: '스텝인 런지 정렬 10회 × 좌우 2세트 — 고관절 충분히 굽혀 착지',
        how: '앞발을 먼저 내디디며 내려가 앞무릎이 발끝 방향을 따라가게 정렬하고, 고관절을 충분히 굽혀 착지한 뒤 일어나기 10회 × 좌우 2세트. 무릎이 안쪽으로 무너지지 않게 하세요.' },
      { name: '고관절 가동성 — 90/90 전환 10회 × 2세트 + 발목 펌프 20회',
        how: '바닥에 앉아 양 무릎을 90도로 꺾어 좌우로 번갈아 넘기는 90/90 전환 10회 × 2세트에 발목 펌프 20회를 더해, 뻣뻣해진 고관절과 발목 가동범위를 먼저 풀어 줍니다.' }
    ],
    painSteps: [
      { name: '오늘은 깊은 전위·대각 런지와 사이드 셔틀 과신전은 쉬기',
        how: '사타구니가 뻐근하거나 당기는 날은 깊게 앞으로 내딛는 전위·대각 런지와 사이드 셔틀에서 과신전으로 미끄러지는 동작을 빼세요. 통증이 있는 동작은 참지 말고 멈춥니다.' },
      { name: '무릎 사이 볼 등척성 스쿼즈 — 통증 없는 범위 10초 × 8회 × 2세트',
        how: '볼이나 쿠션을 무릎 사이에 끼우고 통증이 3/10을 넘지 않는 범위에서 10초 쥐었다 놓기 8회 × 2세트. 아픈 쪽은 힘을 조금 덜 주세요.' },
      { name: '등척성 사이드 어덕션 5초 × 8회 × 2세트',
        how: '의자 옆에 서서 다리를 옆으로 살짝 밀어 5초 버티기 8회 × 2세트. 허벅지 안쪽으로 의자 다리를 미는 느낌으로, 통증이 없는 높이에서만 합니다.' },
      { name: '통증 3/10 이하일 때만 스텝인 런지 정렬 6회 × 좌우 1세트',
        how: '통증이 3/10 이하로 가라앉았을 때만 얕게 내려가는 스텝인 런지 정렬 6회 × 좌우 1세트. 깊게 내려가지 말고 고관절 굴곡과 무릎 정렬만 확인하세요.' }
    ],
    acuteSteps: [
      { name: '즉시 중단 — 런지·사이드 셔틀·스매시 모두 멈추기',
        how: '갑작스러운 날카로운 통증이나 ‘뚝’ 소리, 찢어지는 느낌이 있었으면 오늘 운동은 바로 멈춥니다. 아픈 다리로 버티거나 스트레칭하지 마세요.' },
      { name: '냉찜질 — 10~15분씩 하루 2~3회',
        how: '얼음주머니를 수건에 싸서 사타구니·허벅지 안쪽에 10~15분 올립니다. 피부에 직접 대지 말고 1~2시간 간격으로 반복하세요.' },
      { name: '압박·거상 — 탄력붕대와 다리 올리기',
        how: '탄력붕대나 압박대로 허벅지 안쪽을 적당히 감아 붓기를 줄이고, 눕거나 앉아서 다리를 심장보다 높게 올려 두세요.' },
      { name: '정형외과 진료 — ‘뚝’ 소리·멍·붓기·걷기 불편 기준',
        how: '‘뚝’ 소리가 났거나 멍·붓기가 있거나 걸을 때 불편하면 며칠 기다리지 말고 정형외과에서 확인을 받으세요. 가벼운 당김만 있고 통증이 3/10 이하로 내려오면 등척성 스쿼즈부터 다시 시작합니다.' }
    ]
  };
  var HIP_GROIN_ADDUCTOR_STATS = {
    minutes: HIP_GROIN_ADDUCTOR.minutes,
    painMinutes: HIP_GROIN_ADDUCTOR.painMinutes,
    perWeekMin: HIP_GROIN_ADDUCTOR.perWeekMin,
    perWeekMax: HIP_GROIN_ADDUCTOR.perWeekMax,
    painSafeMax: HIP_GROIN_ADDUCTOR.painSafeMax,
    smdPain: -0.50,
    smdInjury: -0.68,
    cohorts: 13,
    steps: HIP_GROIN_ADDUCTOR.steps.length,
    detailSteps: HIP_GROIN_ADDUCTOR.detailSteps.length,
    painSteps: HIP_GROIN_ADDUCTOR.painSteps.length,
    acuteSteps: HIP_GROIN_ADDUCTOR.acuteSteps.length,
    doiCount: 2, pmidCount: 2, pmcCount: 1
  };
  HIP_GROIN_ADDUCTOR.source = 'Quintana-Cepedal et al., British Journal of Sports Medicine 2024 (DOI: 10.1136/bjsports-2024-108836, PMID 39532315) · ' +
    'Pengked et al., European Journal of General Medicine 2025 (DOI: 10.29333/ejgm/15917) · ' +
    'Short, MacDonald & Strack 2021 (PMC7872466) · Charlton et al. 2017 (PMID 28497284)';
  HIP_GROIN_ADDUCTOR.sourceShort = '참고 논문 · Quintana-Cepedal 2024 BJSM (내전근 약화–사타구니 통증·부상 SMD -0.50·-0.68) · ' +
    'Pengked 2025 (런지 피로–고관절·발목 가동범위↓) · Short 2021 (부하 오류·전신 협응·근력 훈련) · Charlton 2017 (운동치료 재발 방지)';

  /* hipGroinAdductorGuide(entry, profile)
   *   entry: { weakness, note, plan, done, cond, intensity, pain, todayPains }
   *   → { on, level:'acute'|'pain'|'detail'|'prevent', title, label, minutes, guarded, perWeekLabel,
   *       why[], steps[], reason, advice, brief, short, line, guardLine, rehabLine, note,
   *       source, sourceShort, stats }
   * 일반 상태는 주 2~3회 8분 예방 루틴(prevent) 카드가 섭니다.
   * 아픈 부위·메모에 고관절·사타구니·내전근·서혜부·허벅지 안쪽·가랑이 키워드가 있으면 4단계 상세 루틴(detail).
   * 통증·뻐근·당김을 동반하면 pain(guarded): 깊은 전위·대각 런지·사이드 셔틀 과신전을 제한하고
   *   통증 없는 등척성 스쿼즈 위주로 안내합니다.
   * 급성 파열 의심(‘뚝’·찢어짐·갑작스러운 날카로운 통증·붓기·멍·걷기 불편)은 acute(guarded):
   *   즉시 중단·냉찜질·압박·거상·정형외과 진료. */
  function hipGroinAdductorGuide(entry, profile) {
    entry = entry || {};
    guideProfileOf(profile);
    var weak = (entry.weakness || entry.weakSkills || []).filter(Boolean).map(String);
    var done = (entry.done || []).filter(Boolean).map(String);
    var noteText = String(entry.note != null ? entry.note : (entry.text || ''));
    var planText = String(entry.plan != null ? entry.plan
      : (entry.trainingPlan != null ? entry.trainingPlan : (entry.trainPlan || '')));
    var pains = (entry.pain || []).filter(Boolean).map(String);
    var todayPains = (entry.todayPains || entry.pain || []).filter(Boolean).map(String);
    var painAll = U.uniq(pains.concat(todayPains));
    var cond = entry.cond == null || entry.cond === '' ? null : Number(entry.cond);

    function wordIn(text, list) {
      for (var x = 0; x < list.length; x++) if (String(text).indexOf(list[x]) >= 0) return list[x];
      return '';
    }
    var todayHip = wordIn(todayPains.join(' '), HIP_GROIN_ADDUCTOR.words);
    var pastHip = wordIn(painAll.join(' '), HIP_GROIN_ADDUCTOR.words);
    var hipNoteWord = wordIn(noteText, HIP_GROIN_ADDUCTOR.words);
    var hipWeak = '';
    for (var i = 0; i < weak.length && !hipWeak; i++) {
      var ww = wordIn(weak[i], HIP_GROIN_ADDUCTOR.words);
      if (ww) hipWeak = weak[i];
    }
    var hipDone = '';
    for (var d = 0; d < done.length && !hipDone; d++) {
      var dd = wordIn(done[d], HIP_GROIN_ADDUCTOR.words);
      if (dd) hipDone = done[d];
    }
    var planWord = wordIn(planText, HIP_GROIN_ADDUCTOR.words);
    var acuteWord = wordIn(noteText, HIP_GROIN_ADDUCTOR.acuteWords);
    var painWord = wordIn(noteText, HIP_GROIN_ADDUCTOR.painWords);

    var hipContext = !!todayHip || !!pastHip || !!hipNoteWord || !!hipWeak || !!hipDone || !!planWord;
    var acute = hipContext && !!acuteWord;
    var painNow = !acute && (!!todayHip || (!!hipNoteWord && !!painWord));
    var detail = !acute && !painNow && (!!pastHip || !!hipNoteWord || !!hipWeak || !!hipDone || !!planWord);
    var on = true;   /* 일반 상태에서도 주 2~3회 예방 루틴 카드가 섭니다 */
    var level = acute ? 'acute' : (painNow ? 'pain' : (detail ? 'detail' : 'prevent'));
    var guarded = acute || painNow;
    var minutes = acute ? 0 : (painNow ? HIP_GROIN_ADDUCTOR.painMinutes : HIP_GROIN_ADDUCTOR.minutes);

    var why = [];
    if (todayHip) why.push('오늘 ' + todayHip + ' 통증');
    else if (hipNoteWord && (acuteWord || painWord)) why.push('메모 ‘' + hipNoteWord + '’');
    else if (pastHip) why.push('최근 일지 ' + pastHip + ' 통증');
    if (acuteWord) why.push('메모 ‘' + acuteWord + '’');
    else if (painWord && hipNoteWord) why.push('메모 ‘' + painWord + '’');
    if (hipWeak) why.push('약점 ' + hipWeak);
    if (hipDone) why.push('완료훈련 ' + hipDone);
    if (hipNoteWord && !acuteWord && !painWord) why.push('메모 ‘' + hipNoteWord + '’');
    if (planWord) why.push('훈련계획 ‘' + planWord + '’');
    if (cond != null && cond <= HIP_GROIN_ADDUCTOR.painSafeMax) why.push('컨디션 ' + cond);

    var line = '13개 전향적 코호트를 묶은 메타분석에서 내전근 근력 약화가 사타구니 통증(SMD=-0.50)과 훈련 결장 부상(SMD=-0.68)에 유의하게 연관됐고, 외전근이나 내·외전 비율 자체는 유의하지 않았어요. ' +
      '배드민턴 런지 피로는 고관절·발목 가동범위를 줄여 내전근·외전근 부상 위험을 높이므로, 스텝인 런지와 충분한 고관절 굴곡 착지로 부하를 나눠 주세요. ' +
      '외부 부하를 포함한 운동치료는 증상 완화·복귀·재발 방지에 효과가 있고, 부하 오류를 피하면서 전신 협응·단계적 근력 훈련을 함께하는 게 좋아요.';

    if (acute) {
      var aSteps = HIP_GROIN_ADDUCTOR.acuteSteps.map(function (s) { return { name: s.name, how: s.how }; });
      var aTrigger = todayHip ? '오늘 ' + todayHip + '을 아픈 부위로 남겼어요.'
        : '메모에 ‘' + (hipNoteWord || acuteWord) + '’라고 적었어요.';
      return {
        on: true,
        level: level,
        title: HIP_GROIN_ADDUCTOR.title,
        label: '급성 — 즉시 중단 · 냉찜질·압박·거상',
        minutes: 0,
        guarded: true,
        perWeekLabel: HIP_GROIN_ADDUCTOR.perWeekLabel,
        why: why,
        steps: aSteps,
        reason: aTrigger + ' 급성 파열이 의심될 때는 훈련보다 보호가 먼저예요. 즉시 중단하고 냉찜질·압박·거상 뒤 정형외과 진료를 받으세요.',
        advice: '오늘은 런지·사이드 셔틀·스매시 즉시 중단 — 냉찜질 10~15분 + 압박·거상, ‘뚝’·멍·붓기·걷기 불편이면 정형외과 진료.',
        brief: '고관절 급성 — 런지·사이드 셔틀 즉시 중단, 냉찜질·압박·거상·정형외과 진료.',
        short: '고관절 급성 — 런지·사이드 셔틀 즉시 중단, 냉찜질·압박·거상·정형외과 진료.',
        line: line,
        guardLine: (todayHip ? '오늘 ' + todayHip + ' 통증' : '메모 ‘' + (acuteWord || hipNoteWord) + '’') +
          '이 있어 오늘은 런지·사이드 셔틀·스매시를 즉시 중단합니다. ' + PAIN_RULE.stop +
          ' 냉찜질 10~15분·압박·거상으로 붓기를 가라앉히고, ‘뚝’ 소리·멍·붓기·걷기 불편이 있으면 정형외과 진료를 받으세요.',
        rehabLine: '고관절 급성 — 오늘 런지·사이드 셔틀 즉시 중단, 냉찜질·압박·거상, ‘뚝’·멍·붓기 있으면 정형외과 진료.',
        note: '보호 단계에서는 아픈 다리로 버티거나 스트레칭하지 말고 냉찜질·압박·거상만 하세요. 가벼운 당김만 있고 통증이 ' +
          HIP_GROIN_ADDUCTOR.painSafeMax + '/10 이하로 내려오면 등척성 스쿼즈부터 다시 시작합니다.',
        source: HIP_GROIN_ADDUCTOR.source,
        sourceShort: HIP_GROIN_ADDUCTOR.sourceShort,
        stats: HIP_GROIN_ADDUCTOR_STATS
      };
    }

    if (painNow) {
      var pSteps = HIP_GROIN_ADDUCTOR.painSteps.map(function (s) { return { name: s.name, how: s.how }; });
      var pTrigger = todayHip ? '오늘 ' + todayHip + '을 아픈 부위로 남겼어요.'
        : '메모에 ‘' + hipNoteWord + '’와 ‘' + painWord + '’가 적혀 있어요.';
      return {
        on: true,
        level: level,
        title: HIP_GROIN_ADDUCTOR.title,
        label: '통증 — 등척성 스쿼즈 위주 · 약 ' + HIP_GROIN_ADDUCTOR.painMinutes + '분',
        minutes: HIP_GROIN_ADDUCTOR.painMinutes,
        guarded: true,
        perWeekLabel: HIP_GROIN_ADDUCTOR.perWeekLabel,
        why: why,
        steps: pSteps,
        reason: pTrigger + ' 사타구니 통증·뻐근함·당김이 있을 때는 깊은 전위·대각 런지와 사이드 셔틀 과신전을 피하고, 통증 없는 등척성 스쿼즈로 내전근을 지켜 주는 게 먼저예요.',
        advice: '오늘은 통증 없는 범위에서 무릎 사이 볼 등척성 스쿼즈 10초 × 8회부터. 깊은 전위·대각 런지·사이드 셔틀 과신전은 쉬기.',
        brief: '고관절·내전근 통증 — 깊은 전위·대각 런지·사이드 셔틀 과신전 제한, 통증 없는 등척성 스쿼즈 위주.',
        short: '고관절·내전근 통증 — 깊은 전위·대각 런지·사이드 셔틀 과신전 제한, 통증 없는 등척성 스쿼즈 위주.',
        line: line,
        guardLine: (todayHip ? '오늘 ' + todayHip + ' 통증' : '메모의 ‘' + hipNoteWord + '’ ‘' + painWord + '’') +
          '으로 오늘은 깊은 전위·대각 런지와 사이드 셔틀 과신전을 제한하고, 통증 없는 등척성 스쿼즈 위주로 합니다. ' + PAIN_RULE.stop +
          ' 통증이 3/10을 넘으면 그 자리에서 멈추세요.',
        rehabLine: '고관절·내전근 통증 — 오늘은 깊은 전위·대각 런지·사이드 셔틀 과신전 제한, 통증 없는 등척성 스쿼즈 10초 × 8회부터.',
        note: '통증이 있는 날은 스트레칭으로 세게 늘이지 말고, 통증이 3/10 이하인 범위에서만 등척성 스쿼즈를 하세요. ' +
          '통증이 3/10을 넘거나 붓기·멍이 생기면 훈련을 멈추고 진료를 먼저 받으세요.',
        source: HIP_GROIN_ADDUCTOR.source,
        sourceShort: HIP_GROIN_ADDUCTOR.sourceShort,
        stats: HIP_GROIN_ADDUCTOR_STATS
      };
    }

    var srcSteps = detail ? HIP_GROIN_ADDUCTOR.detailSteps : HIP_GROIN_ADDUCTOR.steps;
    var steps = srcSteps.map(function (s) { return { name: s.name, how: s.how }; });
    var trigger2 = hipWeak ? '오늘 약점으로 ‘' + hipWeak + '’를 골랐어요.'
      : hipNoteWord ? '오늘 메모에 ‘' + hipNoteWord + '’라고 적었어요.'
        : pastHip ? '최근 일지에서 ' + pastHip + '을 아픈 부위로 남겼어요.'
          : hipDone ? '오늘 완료훈련에 ‘' + hipDone + '’를 넣었어요.'
            : planWord ? '오늘 훈련계획에 ‘' + planWord + '’가 들어 있어요.'
              : '오늘은 고관절·사타구니 메모가 없어요.';
    var reason = trigger2 + (detail
      ? ' 고관절·내전근 부위 메모가 있어 4단계 상세 루틴으로 — 주 2~3회 8분 등척성 스쿼즈·코펜하겐·스텝인 런지에 고관절 가동성까지 더합니다.'
      : ' 내전근 근력 약화가 사타구니 통증·부상과 유의하게 연관돼 있어, 주 2~3회 8분 등척성 스쿼즈·코펜하겐·스텝인 런지로 미리 지켜 두는 게 좋아요.');
    var advice = detail
      ? '상세 루틴 4단계 — 무릎 사이 볼 스쿼즈 10초 × 12회부터. 코펜하겐·스텝인 런지·90/90 가동성.'
      : '주 2~3회 8분 — 무릎 사이 볼 스쿼즈 10초 × 10회부터. 사이드 플랭크·코펜하겐·스텝인 런지 정렬까지.';
    var brief = detail
      ? '고관절·내전근 상세 — ' + steps[0].name + ' · ' + steps.length + '단계.'
      : '고관절·내전근 — 주 ' + HIP_GROIN_ADDUCTOR.perWeekMin + '~' + HIP_GROIN_ADDUCTOR.perWeekMax +
        '회 ' + HIP_GROIN_ADDUCTOR.minutes + '분 예방 루틴(무릎 사이 볼 등척성 스쿼즈·코펜하겐·스텝인 런지).';
    var label = detail ? '상세 안내 · 약 ' + HIP_GROIN_ADDUCTOR.minutes + '분' : HIP_GROIN_ADDUCTOR.label;

    return {
      on: true,
      level: level,
      title: HIP_GROIN_ADDUCTOR.title,
      label: label,
      minutes: HIP_GROIN_ADDUCTOR.minutes,
      guarded: false,
      perWeekLabel: HIP_GROIN_ADDUCTOR.perWeekLabel,
      why: why,
      steps: steps,
      reason: reason,
      advice: advice,
      brief: brief,
      short: brief,
      line: line,
      guardLine: '',
      rehabLine: detail
        ? '고관절·내전근 상세 — ' + steps[0].name + '부터 · ' + steps.length + '단계.'
        : '고관절·내전근 — 주 ' + HIP_GROIN_ADDUCTOR.perWeekMin + '~' + HIP_GROIN_ADDUCTOR.perWeekMax +
          '회 ' + HIP_GROIN_ADDUCTOR.minutes + '분 예방 루틴(무릎 사이 볼 등척성 스쿼즈·코펜하겐·스텝인 런지).',
      note: '논문들은 주 2~3회 이상, 통증이 없는 범위에서 진행하도록 적용했습니다. 깊은 런지 전에 고관절과 발목을 충분히 풀고, ' +
        '통증이 ' + HIP_GROIN_ADDUCTOR.painSafeMax + '/10을 넘거나 ‘뚝’ 소리·멍·붓기·걷기 불편이 있으면 훈련하지 말고 진료를 먼저 받으세요.',
      source: HIP_GROIN_ADDUCTOR.source,
      sourceShort: HIP_GROIN_ADDUCTOR.sourceShort,
      stats: HIP_GROIN_ADDUCTOR_STATS
    };
  }

  /* ---------- 햄스트링 보호 · 노르딕 편심 — 예방·상세·통증·급성 4분기 + 급수 3단계 (bm-v1.215.0) ----------
   * [KAR25] Karakaş et al. (2025), BIOtecnia (DOI: 10.18633/biotecnia.v27.2554) — 터키 국가대표 배드민턴
   *   선수(남 11·여 6): 노르딕 햄스트링 편심 근력이 민첩성(T-test r = -0.806, p = 0.001)·
   *   10m 스프린트(r = -0.778, p = 0.001)와 강한 상관.
   * [STE25] Stepper et al. (2025), BMJ Open Sport & Exercise Medicine
   *   (DOI: 10.1136/bmjsem-2024-002127, PMID 39897988, PMC11781153) — 배드민턴 부상 19편 체계적 문헌고찰:
   *   하지 부상 41~92%, 근육 좌상 11~64%, 과사용 25~74%. 부상 이력이 있는 유소년 상위 진출 선수 최우선 예방 대상.
   * [XIA26] Xiao, Duan & Weng (2026), Research in Sports Medicine
   *   (DOI: 10.1080/15438627.2026.2680707, PMID 42217216) — 전향적 생체역학 체계적 문헌고찰:
   *   햄스트링·회전근개 강화와 런지·착지 메커니즘 개선 권고.
   * 분기: prevent(주 2회 10~12분 예방 루틴) / detail(햄스트링·허벅지 뒤·엉덩이·좌상 키워드 상세) /
   *   pain(통증·뻐근·당김 — 고강도 스프린트·풀 노르딕 제외, 가벼운 브리지 아이소메트릭·스트레칭) /
   *   acute(‘뚝’ 소리·찢어지는 느낌·걷기 힘듦·갑작스러운 붓기·멍 → 즉시 중단·냉찜질·압박·거상·정형외과 진료).
   * 가드: 컨디션 4 이하 또는 통증 보호 시 고강도 스프린트·풀 노르딕을 빼고 가벼운 브리지 아이소메트릭·
   *   스트레칭으로 전환(통증 3/10 초과 시 중단, guarded).
   * 노르딕 핵심 큐: 어깨~무릎 일직선 유지(허리 과신전·엉덩이 굽힘 최소화), 제어 가능한 범위까지만 천천히
   *   내려가고 세트 사이 10초 휴식, 주 2회·고정 10~12분 내.
   * 같은 입력이면 항상 같은 결과(순수 함수). */
  var HAMSTRING_NORDIC = {
    title: '햄스트링 보호 · 노르딕 편심',
    label: '주 2회 · 10~12분',
    minutes: 10,
    highMinutes: 12,
    painMinutes: 6,
    lightMinutes: 6,
    perWeek: 2, perWeekLabel: '주 2회',
    painSafeMax: 3,
    condGuardMax: 4,
    words: ['햄스트링', '허벅지 뒤', '허벅지뒤', '뒤허벅지', '엉덩이', '좌상', '대퇴이두', '대퇴 후면', '대퇴후면'],
    painWords: ['통증', '뻐근', '당김', '당겨', '아파', '아프', '찌릿'],
    acuteWords: ['뚝', '찢어짐', '찢어', '찢김', '걷기 힘들', '걸을 수 없', '갑작스런 붓기', '갑작스러운 붓기', '붓기', '붓', '부었', '부어', '멍'],
    tiers: {
      low: {
        label: '초심~D조',
        nordic: '노르딕 햄스트링 편심 3회 × 2세트',
        detailNordic: '노르딕 햄스트링 편심 4회 × 3세트',
        nordicHow: '무릎을 꿇고 발목을 고정한 뒤 어깨~무릎 일직선을 유지하며 제어할 수 있는 범위까지만 천천히 앞으로 기울었다가 손으로 짚어 돌아옵니다. 허리를 젖히거나 엉덩이를 굽히지 말고 세트 사이 10초 쉬세요.',
        bridge: '엉덩이 브리지 아이소메트릭 10초 × 8회 × 2세트',
        bridgeHow: '바닥에 누워 무릎을 굽히고 엉덩이를 들어 무릎·골반·어깨가 일직선이 되면 10초 버팁니다. 허리를 과신전하지 말고 엉덩이에 힘을 주며 8회 × 2세트.',
        stretch: '햄스트링 스트레칭 20초 × 좌우 2회',
        stretchHow: '바닥에 앉아 한 다리를 앞으로 뻗고 허리를 곧게 세운 채 발끝 쪽으로 상체를 천천히 기울여 뒤 허벅지가 당기는 지점에서 20초 멈춥니다. 좌우 2회씩, 통증이 3/10을 넘지 않게 하세요.',
        sprint: '10m 가벼운 스텝·달리기 4회',
        sprintHow: '10m 거리를 70% 속도로 가볍게 4회 달립니다. 두 발로 지면을 밀어내는 감각만 확인하고, 허벅지 뒤가 뻐근하면 멈추세요.'
      },
      mid: {
        label: 'C~B조',
        nordic: '노르딕 햄스트링 편심 5회 × 2세트',
        detailNordic: '노르딕 햄스트링 편심 5회 × 3세트',
        nordicHow: '무릎을 꿇고 발목을 고정한 뒤 어깨~무릎 일직선을 유지하며 제어 가능한 범위까지 천천히 내려가 손으로 짚어 돌아옵니다. 허리 과신전·엉덩이 굽힘을 최소화하고 세트 사이 10초 쉬세요.',
        bridge: '엉덩이 브리지 아이소메트릭 10초 × 10회 × 2세트',
        bridgeHow: '바닥에 누워 무릎을 굽히고 엉덩이를 들어 무릎·골반·어깨가 일직선이 되면 10초 버팁니다. 10회 × 2세트, 허리가 꺾이지 않게 배에 힘을 주세요.',
        stretch: '햄스트링 스트레칭 25~30초 × 좌우 2세트',
        stretchHow: '앉아서 한 다리를 뻗고 허리를 곧게 세운 채 발끝 쪽으로 천천히 기울여 뒤 허벅지가 당기는 지점에서 25~30초 버팀, 좌우 2세트.',
        sprint: '10m 가속 스프린트 4~6회',
        sprintHow: '10m 거리를 80~90% 속도로 4~6회 달립니다. 두 발로 지면을 폭발적으로 밀어내고, 회차 사이 30초 쉬며 자세가 무너지지 않게 하세요.'
      },
      high: {
        label: 'A조~자강·선수부',
        nordic: '노르딕 햄스트링 편심 5~6회 × 3세트',
        detailNordic: '노르딕 햄스트링 편심 6~8회 × 3세트',
        nordicHow: '무릎을 꿇고 발목을 고정한 뒤 어깨~무릎 일직선을 유지하며 제어 가능한 가장 낮은 지점까지 천천히 내려가 손으로 짚어 돌아옵니다. 허리 과신전·엉덩이 굽힘을 최소화하고 세트 사이 10초 쉬세요.',
        bridge: '엉덩이 브리지 아이소메트릭 10초 × 12회 × 2세트',
        bridgeHow: '바닥에 누워 무릎을 굽히고 엉덩이를 들어 10초 버티기 12회 × 2세트. 여유가 있으면 한 다리로 번갈아 해도 좋지만 골반이 기울지 않게 하세요.',
        stretch: '햄스트링 스트레칭 30초 × 좌우 2세트',
        stretchHow: '앉아서 한 다리를 뻗고 허리를 곧게 세운 채 30초 버팁니다. 좌우 2세트, 반동 없이 천천히.',
        sprint: '10m 가속 스프린트 6회 + T-test 민첩성 3회',
        sprintHow: '10m 가속 스프린트 6회 뒤, 콘을 T자로 놓고 앞·좌·우·뒤로 움직이는 T-test 민첩성 드릴을 3회 합니다. 노르딕 편심 근력은 민첩성·10m 스프린트와 강한 상관이 있으니 자세를 유지한 채 속도를 올리세요.'
      }
    },
    painSteps: [
      { name: '오늘은 고강도 스프린트·풀 노르딕·깊은 런지 제외',
        how: '햄스트링이 아프거나 뻐근한 날은 고강도 스프린트와 풀 노르딕, 깊게 앞으로 내딛는 런지를 빼세요. 통증이 있는 동작은 참지 말고 멈춥니다.' },
      { name: '가벼운 엉덩이 브리지 아이소메트릭 — 통증 없는 범위 5~10초 × 8회 × 2세트',
        how: '바닥에 누워 무릎을 굽히고 엉덩이를 살짝 들어 통증이 3/10을 넘지 않는 범위에서 5~10초 버티기 8회 × 2세트. 아픈 쪽은 힘을 조금 덜 주세요.' },
      { name: '햄스트링 스트레칭 — 통증 3/10 이하에서만 20초 × 좌우 2회',
        how: '앉아서 한 다리를 뻗고 허리를 곧게 세운 채 뒤 허벅지가 살짝 당기는 지점에서 20초 멈춥니다. 세게 늘이지 말고 좌우 2회씩만 하세요.' },
      { name: '통증 3/10 이하일 때만 가벼운 걷기·조깅, 넘으면 중단',
        how: '통증이 3/10 이하로 가라앉았을 때만 가볍게 걷거나 조깅으로 확인합니다. 3/10을 넘거나 걷기 힘들면 바로 멈추고 진료를 먼저 생각하세요.' }
    ],
    lightSteps: [
      { name: '오늘은 고강도 스프린트·풀 노르딕은 쉬기',
        how: '컨디션이 4 이하인 날은 고강도 스프린트와 풀 노르딕을 빼고 다음 훈련으로 미룹니다.' },
      { name: '가벼운 엉덩이 브리지 아이소메트릭 5~10초 × 8회 × 2세트',
        how: '바닥에 누워 무릎을 굽히고 엉덩이를 살짝 들어 무릎·골반·어깨가 일직선이 되면 5~10초 버티기 8회 × 2세트. 허리를 젖히지 말고 천천히 하세요.' },
      { name: '햄스트링 스트레칭 20~30초 × 좌우 2세트',
        how: '앉아서 한 다리를 뻗고 허리를 곧게 세운 채 뒤 허벅지가 당기는 지점에서 20~30초 버팀, 좌우 2세트.' },
      { name: '통증이 3/10을 넘으면 바로 멈추기',
        how: '오늘은 가벼운 범위에서만 하고, 통증이 3/10을 넘으면 그 자리에서 멈춰 쉬세세요. 내일 아침 상태를 보고 다음 단계로 올리세요.' }
    ],
    acuteSteps: [
      { name: '즉시 중단 — 스프린트·스쿼트·스매시 모두 멈추기',
        how: '갑작스러운 ‘뚝’ 소리나 찢어지는 느낌, 걷기 힘듦이 있었으면 오늘 운동은 바로 멈춥니다. 아픈 다리로 버티거나 스트레칭하지 마세요.' },
      { name: '냉찜질 — 10~15분씩 하루 2~3회',
        how: '얼음주머니를 수건에 싸서 허벅지 뒤에 10~15분 올립니다. 피부에 직접 대지 말고 1~2시간 간격으로 반복하세요.' },
      { name: '압박·거상 — 탄력붕대와 다리 올리기',
        how: '탄력붕대나 압박대로 허벅지를 적당히 감아 붓기를 줄이고, 눕거나 앉아서 다리를 심장보다 높게 올려 두세요.' },
      { name: '정형외과 진료 — ‘뚝’ 소리·멍·붓기·걷기 힘듦 기준',
        how: '‘뚝’ 소리가 났거나 멍·붓기가 있거나 걸을 때 힘들면 며칠 기다리지 말고 정형외과에서 확인을 받으세요. 가벼운 당김만 있고 통증이 3/10 이하로 내려오면 브리지 아이소메트릭부터 다시 시작합니다.' }
    ]
  };
  var HAMSTRING_NORDIC_STATS = {
    minutes: HAMSTRING_NORDIC.minutes,
    highMinutes: HAMSTRING_NORDIC.highMinutes,
    painMinutes: HAMSTRING_NORDIC.painMinutes,
    lightMinutes: HAMSTRING_NORDIC.lightMinutes,
    perWeek: HAMSTRING_NORDIC.perWeek,
    painSafeMax: HAMSTRING_NORDIC.painSafeMax,
    condGuardMax: HAMSTRING_NORDIC.condGuardMax,
    maleAthletes: 11,
    femaleAthletes: 6,
    athletes: 17,
    agilityR: -0.806,
    agilityP: 0.001,
    sprint10mR: -0.778,
    sprint10mP: 0.001,
    reviews: 19,
    lowerLimbInjuryMinPct: 41,
    lowerLimbInjuryMaxPct: 92,
    strainMinPct: 11,
    strainMaxPct: 64,
    overuseMinPct: 25,
    overuseMaxPct: 74,
    steps: 4, detailSteps: 4, painSteps: 4, lightSteps: 4, acuteSteps: 4,
    tiers: 3, doiCount: 3, pmidCount: 2, pmcCount: 1
  };
  HAMSTRING_NORDIC.source = 'Karakaş et al., BIOtecnia 2025 (DOI: 10.18633/biotecnia.v27.2554) · ' +
    'Stepper et al., BMJ Open Sport & Exercise Medicine 2025 (DOI: 10.1136/bmjsem-2024-002127, PMID 39897988, PMC11781153) · ' +
    'Xiao, Duan & Weng, Research in Sports Medicine 2026 (DOI: 10.1080/15438627.2026.2680707, PMID 42217216)';
  HAMSTRING_NORDIC.sourceShort = '참고 논문 · Karakaş 2025 BIOtecnia (남 11·여 6: 노르딕 편심–T-test r = -0.806·10m 스프린트 r = -0.778) · ' +
    'Stepper 2025 BMJ Open SEM (19편: 하지 부상 41~92%·근육 좌상 11~64%·과사용 25~74%) · ' +
    'Xiao 2026 Research in Sports Medicine (햄스트링·회전근개 강화·런지·착지 메커니즘)';

  /* 급수 → 햄스트링 단계 (low 초심~D조 / mid C~B조 / high A조~자강·선수부) */
  function hamstringNordicTierOf(level) {
    var tier = GRADE_TIER[gradeOf(level)];
    if (tier == null || tier < 0) return 'mid';
    if (tier <= 1) return 'low';
    if (tier <= 3) return 'mid';
    return 'high';
  }

  /* hamstringNordicGuide(entry, profile)
   *   entry: { weakness, note, plan, done, cond, intensity, pain, todayPains }
   *   → { on, level:'acute'|'pain'|'detail'|'prevent', title, label, minutes, tier, tierLabel, guarded,
   *       perWeekLabel, why[], steps[], cue[], reason, advice, brief, short, line, guardLine, rehabLine,
   *       note, source, sourceShort, stats }
   * 일반 상태는 주 2회 10~12분 예방 루틴(prevent).
   * 햄스트링·허벅지 뒤·엉덩이·좌상 키워드가 있으면 4단계 상세 루틴(detail).
   * 통증·뻐근·당김을 동반하면 pain(guarded): 고강도 스프린트·풀 노르딕 제외, 가벼운 브리지 아이소메트릭·스트레칭.
   * 급성 의심(‘뚝’·찢어짐·걷기 힘듦·갑작스러운 붓기·멍)은 acute(guarded): 즉시 중단·냉찜질·압박·거상·정형외과 진료.
   * 컨디션 4 이하도 고강도 스프린트·풀 노르딕을 빼고 가벼운 브리지·스트레칭으로 전환(guarded). */
  function hamstringNordicGuide(entry, profile) {
    entry = entry || {};
    var prof = guideProfileOf(profile);
    var tier = hamstringNordicTierOf(prof.level);
    var t = HAMSTRING_NORDIC.tiers[tier];
    var weak = (entry.weakness || entry.weakSkills || []).filter(Boolean).map(String);
    var done = (entry.done || []).filter(Boolean).map(String);
    var noteText = String(entry.note != null ? entry.note : (entry.text || ''));
    var planText = String(entry.plan != null ? entry.plan
      : (entry.trainingPlan != null ? entry.trainingPlan : (entry.trainPlan || '')));
    var pains = (entry.pain || []).filter(Boolean).map(String);
    var todayPains = (entry.todayPains || entry.pain || []).filter(Boolean).map(String);
    var painAll = U.uniq(pains.concat(todayPains));
    var cond = entry.cond == null || entry.cond === '' ? null : Number(entry.cond);

    function wordIn(text, list) {
      for (var x = 0; x < list.length; x++) if (String(text).indexOf(list[x]) >= 0) return list[x];
      return '';
    }
    function painWordIn(list) {
      for (var x = 0; x < list.length; x++) {
        var p = String(list[x]);
        if (p === '허벅지' || p === '햄스트링' || p === '엉덩이' || p === '뒤허벅지' || p === '허벅지 뒤') return p;
      }
      return '';
    }
    var todayHam = painWordIn(todayPains);
    var pastHam = painWordIn(painAll);
    var hamNoteWord = wordIn(noteText, HAMSTRING_NORDIC.words);
    var hamWeak = '';
    for (var i = 0; i < weak.length && !hamWeak; i++) {
      var ww = wordIn(weak[i], HAMSTRING_NORDIC.words);
      if (ww) hamWeak = weak[i];
    }
    var hamDone = '';
    for (var d = 0; d < done.length && !hamDone; d++) {
      var dd = wordIn(done[d], HAMSTRING_NORDIC.words);
      if (dd) hamDone = done[d];
    }
    var planWord = wordIn(planText, HAMSTRING_NORDIC.words);
    var acuteWord = wordIn(noteText, HAMSTRING_NORDIC.acuteWords);
    var painWord = wordIn(noteText, HAMSTRING_NORDIC.painWords);

    var hamContext = !!todayHam || !!pastHam || !!hamNoteWord || !!hamWeak || !!hamDone || !!planWord;
    var acute = hamContext && !!acuteWord;
    var painNow = !acute && (!!todayHam || (!!hamNoteWord && !!painWord));
    var detail = !acute && !painNow && (!!pastHam || !!hamNoteWord || !!hamWeak || !!hamDone || !!planWord);
    var lowCond = cond != null && cond <= HAMSTRING_NORDIC.condGuardMax;
    var level = acute ? 'acute' : (painNow ? 'pain' : (detail ? 'detail' : 'prevent'));
    var guarded = acute || painNow || lowCond;
    var minutes = acute ? 0
      : (painNow || lowCond) ? HAMSTRING_NORDIC.painMinutes
        : (tier === 'high' ? HAMSTRING_NORDIC.highMinutes : HAMSTRING_NORDIC.minutes);

    var why = [];
    if (todayHam) why.push('오늘 ' + todayHam + ' 통증');
    else if (hamNoteWord && (acuteWord || painWord)) why.push('메모 ‘' + hamNoteWord + '’');
    else if (pastHam) why.push('최근 일지 ' + pastHam + ' 통증');
    if (acuteWord) why.push('메모 ‘' + acuteWord + '’');
    else if (painWord && hamNoteWord) why.push('메모 ‘' + painWord + '’');
    if (hamWeak) why.push('약점 ' + hamWeak);
    if (hamDone) why.push('완료훈련 ' + hamDone);
    if (hamNoteWord && !acuteWord && !painWord) why.push('메모 ‘' + hamNoteWord + '’');
    if (planWord) why.push('훈련계획 ‘' + planWord + '’');
    if (lowCond) why.push('컨디션 ' + cond);

    var line = '터키 국가대표 배드민턴 선수 남 11명·여 6명을 측정한 연구에서 노르딕 햄스트링 편심 근력이 민첩성(T-test r = -0.806)과 10m 스프린트(r = -0.778)에 강한 상관을 보였습니다. ' +
      '배드민턴 부상 19편을 모은 체계적 문헌고찰에서는 하지 부상이 41~92%, 근육 좌상이 11~64%, 과사용 부상이 25~74%를 차지했고, 부상 이력이 있는 유소년 상위 진출 선수가 최우선 예방 대상이었습니다. ' +
      '전향적 연구 검토는 햄스트링·회전근개 강화와 런지·착지 메커니즘 개선을 권고했습니다.';
    var cue = [
      '① 노르딕 핵심 — 어깨~무릎을 일직선으로 유지하고 허리 과신전·엉덩이 굽힘을 최소화하세요.',
      '② 제어 가능한 범위까지만 천천히 내려가고, 힘이 풀리기 전에 손으로 짚어 돌아오세요. 세트 사이 10초 휴식.',
      '③ 주 2회·고정 10~12분 안으로 — 매일 몰아치지 말고 규칙적으로 넣으세요.',
      '④ 노르딕 편심 근력은 민첩성(T-test r = -0.806)·10m 스프린트(r = -0.778)와 강한 상관 — 코트 스피드와 직결됩니다.',
      tier === 'low' ? '⑤ 초심~D조는 3회 × 2세트 — 무릎 꿇고 천천히 기울기만 해도 충분합니다.'
        : tier === 'mid' ? '⑤ C~B조는 5회 × 2세트 + 10m 가속 스프린트 4~6회로 코트 속도까지 연결하세요.'
          : '⑤ A조~자강·선수부는 5~6회 × 3세트 + T-test 민첩성으로 마무리하세요.'
    ];
    if (guarded && !acute) {
      cue.push('오늘은 ' + (painNow
        ? (todayHam ? '오늘 ' + todayHam + ' 통증' : '메모의 ‘' + (hamNoteWord || painWord) + '’')
        : '컨디션 ' + cond) +
        '이 있어 고강도 스프린트·풀 노르딕은 빼고 가벼운 브리지 아이소메트릭·스트레칭으로 전환합니다. 통증이 ' +
        HAMSTRING_NORDIC.painSafeMax + '/10을 넘으면 그 자리에서 멈추세요.');
    }

    if (acute) {
      var aSteps = HAMSTRING_NORDIC.acuteSteps.map(function (s) { return { name: s.name, how: s.how }; });
      var aTrigger = todayHam ? '오늘 ' + todayHam + '을 아픈 부위로 남겼어요.'
        : '메모에 ‘' + (hamNoteWord || acuteWord) + '’라고 적었어요.';
      return {
        on: true,
        level: level,
        title: HAMSTRING_NORDIC.title,
        label: '급성 — 즉시 중단 · 냉찜질·압박·거상',
        minutes: 0,
        tier: tier,
        tierLabel: t.label,
        guarded: true,
        perWeekLabel: HAMSTRING_NORDIC.perWeekLabel,
        why: why,
        steps: aSteps,
        cue: cue,
        reason: aTrigger + ' 급성 햄스트링 손상이 의심될 때는 훈련보다 보호가 먼저예요. 즉시 중단하고 냉찜질·압박·거상 뒤 정형외과 진료를 받으세요.',
        advice: '오늘은 스프린트·스쿼트·스매시 즉시 중단 — 냉찜질 10~15분 + 압박·거상, ‘뚝’·멍·붓기·걷기 힘듦이면 정형외과 진료.',
        brief: '햄스트링 급성 — 스프린트·스쿼트·스매시 즉시 중단, 냉찜질·압박·거상·정형외과 진료.',
        short: '햄스트링 급성 — 스프린트·스쿼트·스매시 즉시 중단, 냉찜질·압박·거상·정형외과 진료.',
        line: line,
        guardLine: (todayHam ? '오늘 ' + todayHam + ' 통증' : '메모 ‘' + (acuteWord || hamNoteWord) + '’') +
          '이 있어 오늘은 스프린트·스쿼트·스매시를 즉시 중단합니다. ' + PAIN_RULE.stop +
          ' 냉찜질 10~15분·압박·거상으로 붓기를 가라앉히고, ‘뚝’ 소리·멍·붓기·걷기 힘듦이 있으면 정형외과 진료를 받으세요.',
        rehabLine: '햄스트링 급성 — 오늘 스프린트·스쿼트·스매시 즉시 중단, 냉찜질·압박·거상, ‘뚝’·멍·붓기 있으면 정형외과 진료.',
        note: '보호 단계에서는 아픈 다리로 버티거나 스트레칭하지 말고 냉찜질·압박·거상만 하세요. 가벼운 당김만 있고 통증이 ' +
          HAMSTRING_NORDIC.painSafeMax + '/10 이하로 내려오면 가벼운 브리지 아이소메트릭부터 다시 시작합니다.',
        source: HAMSTRING_NORDIC.source,
        sourceShort: HAMSTRING_NORDIC.sourceShort,
        stats: HAMSTRING_NORDIC_STATS
      };
    }

    if (painNow) {
      var pSteps = HAMSTRING_NORDIC.painSteps.map(function (s) { return { name: s.name, how: s.how }; });
      var pTrigger = todayHam ? '오늘 ' + todayHam + '을 아픈 부위로 남겼어요.'
        : '메모에 ‘' + hamNoteWord + '’와 ‘' + painWord + '’가 적혀 있어요.';
      return {
        on: true,
        level: level,
        title: HAMSTRING_NORDIC.title,
        label: '통증 — 가벼운 브리지·스트레칭 · 약 ' + HAMSTRING_NORDIC.painMinutes + '분',
        minutes: HAMSTRING_NORDIC.painMinutes,
        tier: tier,
        tierLabel: t.label,
        guarded: true,
        perWeekLabel: HAMSTRING_NORDIC.perWeekLabel,
        why: why,
        steps: pSteps,
        cue: cue,
        reason: pTrigger + ' 햄스트링 통증·뻐근함·당김이 있을 때는 고강도 스프린트와 풀 노르딕을 피하고, 통증 없는 가벼운 브리지 아이소메트릭·스트레칭으로 지켜 주는 게 먼저예요.',
        advice: '오늘은 가벼운 엉덩이 브리지 아이소메트릭과 스트레칭만 — 고강도 스프린트·풀 노르딕 제외, 통증 3/10 넘으면 멈추기.',
        brief: '햄스트링 통증 — 고강도 스프린트·풀 노르딕 제외, 가벼운 브리지 아이소메트릭·스트레칭 · 통증 3/10 넘으면 멈춤.',
        short: '햄스트링 통증 — 고강도 스프린트·풀 노르딕 제외, 가벼운 브리지 아이소메트릭·스트레칭 · 통증 3/10 넘으면 멈춤.',
        line: line,
        guardLine: (todayHam ? '오늘 ' + todayHam + ' 통증' : '메모의 ‘' + hamNoteWord + '’ ‘' + painWord + '’') +
          '으로 오늘은 고강도 스프린트·풀 노르딕을 제외하고 가벼운 엉덩이 브리지 아이소메트릭·스트레칭만 합니다. ' + PAIN_RULE.stop +
          ' 통증이 3/10을 넘으면 그 자리에서 멈추세요.',
        rehabLine: '햄스트링 통증 — 오늘은 고강도 스프린트·풀 노르딕 제외, 가벼운 브리지 아이소메트릭·스트레칭만.',
        note: '통증이 있는 날은 스트레칭을 세게 늘이지 말고, 통증이 3/10 이하인 범위에서만 브리지 아이소메트릭을 하세요. ' +
          '통증이 3/10을 넘거나 ‘뚝’ 소리·멍·붓기·걷기 힘듦이 생기면 훈련을 멈추고 진료를 먼저 받으세요.',
        source: HAMSTRING_NORDIC.source,
        sourceShort: HAMSTRING_NORDIC.sourceShort,
        stats: HAMSTRING_NORDIC_STATS
      };
    }

    var light = lowCond;
    var steps;
    if (light) {
      steps = HAMSTRING_NORDIC.lightSteps.map(function (s) { return { name: s.name, how: s.how }; });
    } else if (detail) {
      steps = [
        { name: t.detailNordic, how: t.nordicHow },
        { name: t.bridge, how: t.bridgeHow },
        { name: t.sprint, how: t.sprintHow },
        { name: t.stretch, how: t.stretchHow }
      ];
    } else {
      steps = [
        { name: t.nordic, how: t.nordicHow },
        { name: t.bridge, how: t.bridgeHow },
        { name: t.stretch, how: t.stretchHow },
        { name: t.sprint, how: t.sprintHow }
      ];
    }
    var trigger2 = hamWeak ? '오늘 약점으로 ‘' + hamWeak + '’를 골랐어요.'
      : hamNoteWord ? '오늘 메모에 ‘' + hamNoteWord + '’라고 적었어요.'
        : pastHam ? '최근 일지에서 ' + pastHam + '을 아픈 부위로 남겼어요.'
          : hamDone ? '오늘 완료훈련에 ‘' + hamDone + '’를 넣었어요.'
            : planWord ? '오늘 훈련계획에 ‘' + planWord + '’가 들어 있어요.'
              : '오늘은 햄스트링 메모가 없어요.';
    var reason = trigger2 + (light
      ? ' 컨디션이 ' + HAMSTRING_NORDIC.condGuardMax + ' 이하라 고강도 스프린트·풀 노르딕을 빼고 가벼운 브리지 아이소메트릭·스트레칭으로 전환합니다.'
      : detail ? ' 햄스트링 부위 메모가 있어 4단계 상세 루틴으로 — 노르딕 편심·엉덩이 브리지·스트레칭에 스프린트까지 더합니다.'
        : ' 노르딕 햄스트링 편심 근력이 민첩성·10m 스프린트와 강한 상관을 보여, 주 2회 10~12분 예방 루틴으로 미리 지켜 두는 게 좋아요.');
    var advice = light
      ? '오늘은 컨디션 ' + cond + '이라 고강도 스프린트·풀 노르딕은 빼고 가벼운 엉덩이 브리지 아이소메트릭·스트레칭만 — 통증 3/10 넘으면 멈추기.'
      : detail ? '상세 루틴 4단계 — ' + t.detailNordic + '부터. 엉덩이 브리지·' + t.sprint + '· 스트레칭.'
        : '주 2회 10~12분 — ' + t.nordic + '부터. 엉덩이 브리지·스트레칭·' + t.sprint + '.';
    var brief = light
      ? '햄스트링 — 컨디션 ' + cond + ' 가드 · 고강도 스프린트·풀 노르딕 제외, 가벼운 브리지 아이소메트릭·스트레칭.'
      : detail ? '햄스트링 상세 — ' + t.detailNordic + ' · 4단계.'
        : '햄스트링 — 주 2회 10~12분 예방 루틴(노르딕 편심·엉덩이 브리지·스트레칭·스프린트).';
    var label = light ? '가드 · 가벼운 브리지·스트레칭 · 약 ' + HAMSTRING_NORDIC.lightMinutes + '분'
      : detail ? '상세 안내 · 약 ' + minutes + '분' : HAMSTRING_NORDIC.label;
    var guardLine = light
      ? '오늘은 컨디션 ' + cond + '이라 고강도 스프린트·풀 노르딕을 빼고 가벼운 엉덩이 브리지 아이소메트릭·스트레칭으로 전환합니다. 통증이 ' +
        HAMSTRING_NORDIC.painSafeMax + '/10을 넘으면 그 자리에서 멈추세요.'
      : '';

    return {
      on: true,
      level: level,
      title: HAMSTRING_NORDIC.title,
      label: label,
      minutes: minutes,
      tier: tier,
      tierLabel: t.label,
      guarded: guarded,
      perWeekLabel: HAMSTRING_NORDIC.perWeekLabel,
      why: why,
      steps: steps,
      cue: cue,
      reason: reason,
      advice: advice,
      brief: brief,
      short: brief,
      line: line,
      guardLine: guardLine,
      rehabLine: light ? '햄스트링 — 오늘은 강도 낮춰 가벼운 엉덩이 브리지 아이소메트릭·스트레칭만.'
        : detail ? '햄스트링 상세 — ' + steps[0].name + '부터 · ' + steps.length + '단계.'
          : '햄스트링 — 주 2회 10~12분 예방 루틴(노르딕 편심·엉덩이 브리지·스트레칭·스프린트).',
      note: '논문들은 주 2회 이상 규칙적으로, 통증이 없는 범위에서 진행하도록 적용했습니다. 노르딕은 어깨~무릎 일직선을 유지하고 제어 가능한 범위까지만 천천히 내려가세요. ' +
        '통증이 ' + HAMSTRING_NORDIC.painSafeMax + '/10을 넘거나 ‘뚝’ 소리·멍·붓기·걷기 힘듦이 있으면 훈련하지 말고 진료를 먼저 받으세요.',
      source: HAMSTRING_NORDIC.source,
      sourceShort: HAMSTRING_NORDIC.sourceShort,
      stats: HAMSTRING_NORDIC_STATS
    };
  }

  /* ---------- 서브 리시브 · 4구 압박 & 전환점 — 급수 3단계 × 단식/복식 (bm-v1.215.0) ----------
   * [GAW13] Gawin, Beyer & Seidler (2013), International Journal of Performance Analysis in Sport
   *   (DOI: 10.1080/24748668.2013.11868694) — 복식 국제대회 분석: 상위권 선수일수록 더 빠르게,
   *   네트 가까이·높은 타점에서 두 발 폭발적 출발 + 팔을 셔틀 쪽 직선으로 뻗어 리시브.
   * [CAR20] Carboch & Smoček (2020), International Journal of Physical Education, Fitness & Sports
   *   (DOI: 10.34256/ijpefs2014) — 2017 세계선수권·전영오픈 30경기(남 1,241·여 1,251 랠리):
   *   짧은 서브 리시브 시 로브는 네트 샷보다 효율이 4~5% 낮음(남성 네트샷 51.2% vs 로브 46.3%, 드라이브 63.2%).
   * [HAM24] Hammes & Link (2024), Journal of Sports Sciences
   *   (DOI: 10.1080/02640414.2024.2323327 · PMID 38477311) — 2022 세계선수권 단식:
   *   직접 득점의 45.5%는 스매시지만 긍정적 흐름 전환(perturbation)의 30.1%는 네트 샷,
   *   직접 실수의 56.4%는 미드코트, 부정적 전환의 40.0%는 백코트에서 발생.
   * 분기: 급수 3단계(low 초심~D조 / mid C~B조 / high A조~자강·선수부) × 단식/복식.
   *   짧은 서브를 습관적으로 띄우지 않고 네트 앞 샷·푸시·플랫 드라이브로 먼저 압박
   *   (단식은 네트 앞 긍정적 전환→상대 띄움 유도, 복식은 높은 타점 직선 리시브→4구 후위 공격 연결).
   * 가드: 컨디션 4 이하 또는 무릎·발목·허리·손목·어깨·팔꿈치 통증 → 폭발적 전위 점프·강한 드라이브 대신
   *   제자리 안정된 네트 리시브(강도 60%, guarded).
   * 노출: 약점·메모·훈련계획에 리시브·서브 리시브·4구·전환·네트 샷·푸시·플랫 드라이브·짧은 서브가 있으면
   *   weak/note/plan, 없어도 base 단계 기본 접힘 카드로 열람 가능.
   * 같은 입력이면 항상 같은 결과(순수 함수). */
  var SERVE_RETURN_PRESS = {
    title: '서브 리시브 · 4구 압박 & 전환점',
    minutes: { singles: 9, doubles: 8 },
    guardMinutes: { singles: 6, doubles: 5 },
    weakWords: ['서브 리시브', '리시브', '4구', '전환', '네트 샷', '네트샷', '푸시', '플랫 드라이브', '짧은 서브'],
    noteWords: ['서브 리시브', '리시브', '4구', '전환', '네트 샷', '네트샷', '푸시', '플랫 드라이브', '짧은 서브'],
    planWords: ['서브 리시브', '리시브', '4구', '전환', '네트 샷', '네트샷', '푸시', '플랫 드라이브', '짧은 서브'],
    doublesWords: ['복식', '혼복', '혼합', 'doubles'],
    singlesWords: ['단식', 'singles'],
    painAreas: ['무릎', '발목', '아킬레스건', '허리', '손목', '어깨', '팔꿈치'],
    condGuardMax: 4,
    guardSpeedPct: 60,
    tiers: {
      low: {
        label: '초심~D조',
        doubles: {
          sets: '8개 × 2세트',
          line: '초심~D조 복식은 짧은 서브를 습관적으로 띄우지 말고 네트 앞 샷·푸시로 먼저 압박하는 것부터 — 8개 × 2세트.',
          advice: '네트 앞 샷·푸시 8개 × 2세트 → 네트 샷 후 4구 연결 8구 × 2세트.',
          drills: [
            { name: '짧은 서브 네트 샷 — 네트 위 10cm', sets: '8개 × 2세트',
              how: '파트너의 짧은 서브를 네트 앞에서 받아 네트 위 10cm 안으로 떨어뜨립니다. 라켓을 뒤로 빼지 말고 발을 앞으로 내디뎌 타점을 높게 잡으세요.' },
            { name: '네트 샷 → 전위 대기 → 4구 연결', sets: '8구 × 2세트',
              how: '네트 샷을 보낸 뒤 바로 네트 앞에 붙어 서서 상대가 띄운 4구를 높은 타점에서 내려 칩니다. 두 발로 함께 밀어내는 출발을 가볍게 연습하세요.' }
          ]
        },
        singles: {
          sets: '8개 × 2세트',
          line: '초심~D조 단식은 짧은 서브를 네트 앞 샷·푸시로 받아 상대를 앞으로 끌어당겨 띄우게 만드는 것부터 — 8개 × 2세트.',
          advice: '짧은 서브 네트 샷 8개 × 2세트 → 상대 띄움 유도 후 4구 준비 8구 × 2세트.',
          drills: [
            { name: '짧은 서브 네트 샷 — 직선·대각 번갈아', sets: '8개 × 2세트',
              how: '파트너의 짧은 서브를 네트 앞에서 받아 직선·대각으로 번갈아 네트 위 10cm 안으로 떨어지는 네트 샷을 넣습니다. 로브로 띄우지 말고 상대를 앞으로 끌어내세요.' },
            { name: '네트 샷 → 상대 띄움 확인 → 4구 준비', sets: '8구 × 2세트',
              how: '네트 샷을 보낸 뒤 상대가 공을 띄우면 미드코트로 물러나 4구를 칠 준비를 합니다. 상대가 네트로 받아오면 다시 앞으로 붙어 다음 공을 받으세요.' }
          ]
        }
      },
      mid: {
        label: 'C~B조',
        doubles: {
          sets: '10개 × 3세트',
          line: 'C~B조 복식은 짧은 서브를 높은 타점에서 직선으로 플랫하게 받아 네트 앞을 먼저 누르고, 상대가 띄운 4구를 후위 공격으로 연결 — 10개 × 3세트.',
          advice: '높은 타점 직선 리시브 10개 × 3세트 → 4구 후위 공격 연결 10구 × 3세트.',
          drills: [
            { name: '높은 타점 직선 리시브 — 푸시·플랫 드라이브', sets: '10개 × 3세트',
              how: '짧은 서브를 네트 가까이 두 발로 폭발적으로 출발해 높은 타점에서 직선으로 받습니다. 팔을 셔틀 쪽으로 곧게 뻗고, 높게 올라온 서브는 플랫 드라이브로 먼저 누르세요.' },
            { name: '직선 리시브 → 4구 후위 공격 연결', sets: '10구 × 3세트',
              how: '첫 리시브를 직선으로 보낸 뒤 후위 파트너가 4구를 공격하고 앞 사람은 네트 앞을 막는 연결. 짧은 서브 리시브에서 로브는 네트 샷보다 효율이 4~5% 낮으니 습관적으로 띄우지 마세요.' }
          ]
        },
        singles: {
          sets: '10개 × 3세트',
          line: 'C~B조 단식은 짧은 서브를 네트 앞 샷으로 받아 상대를 앞으로 끌어내고, 상대가 띄운 4구를 미드코트에서 결정구로 연결 — 10개 × 3세트.',
          advice: '짧은 서브 네트 샷 10개 × 3세트 → 미드코트 4구 공격 10구 × 3세트.',
          drills: [
            { name: '짧은 서브 네트 샷 → 상대 띄움 유도', sets: '10개 × 3세트',
              how: '네트 앞에서 짧은 서브를 받아 로브 대신 네트 샷으로 상대를 앞으로 끌어냅니다. 남자 네트 샷 51.2% vs 로브 46.3% — 먼저 앞에서 누르세요.' },
            { name: '네트 샷 → 미드코트 4구 결정구', sets: '10구 × 3세트',
              how: '네트 샷 뒤 상대가 띄우면 미드코트로 물러나 4구를 내려 칩니다. 미드코트에서 실수가 가장 많이 나오므로(직접 실수 56.4%) 발을 멈추고 타점을 몸 앞에 두세요.' }
          ]
        }
      },
      high: {
        label: 'A조~자강·선수부',
        doubles: {
          sets: '12구 × 3세트',
          line: 'A조~자강·선수부 복식은 짧은 서브를 네트 가까이 두 발 폭발적 출발로 높은 타점에서 직선·대각 리시브하고, 4구 후위 공격으로 연결하며 전환점을 만드세요 — 12구 × 3세트.',
          advice: '두 발 폭발적 출발 + 높은 타점 직선·대각 리시브 12구 × 3세트 → 4구 후위 공격 연결.',
          drills: [
            { name: '두 발 폭발적 출발 — 높은 타점 직선·대각 리시브', sets: '12구 × 3세트',
              how: '파트너의 짧은 서브에 네트 가까이 두 발로 폭발적으로 출발해 높은 타점에서 직선·대각으로 받습니다. 팔을 셔틀 쪽으로 직선으로 뻗고, 상대가 읽지 못하게 방향을 섞으세요.' },
            { name: '4구 후위 공격 연결 → 전환점 만들기', sets: '12구 × 3세트',
              how: '첫 리시브를 직선으로 눌러 상대가 띄우면 후위 파트너가 4구를 공격하고, 상대가 앞으로 나오면 바로 뒤로 밀어 전환점을 만듭니다. 플랫 드라이브가 가장 효율적이었습니다(63.2%).' }
          ]
        },
        singles: {
          sets: '12구 × 3세트',
          line: 'A조~자강·선수부 단식은 네트 샷으로 긍정적 전환(30.1%)을 먼저 만들고, 상대가 띄운 4구를 미드코트에서 실수 없이 마무리하세요 — 12구 × 3세트.',
          advice: '네트 샷으로 전환점 만들기 12구 × 3세트 → 미드코트 4구 결정구 12구 × 3세트.',
          drills: [
            { name: '짧은 서브 네트 샷 → 긍정적 전환 만들기', sets: '12구 × 3세트',
              how: '짧은 서브를 네트 앞에서 받아 네트 샷으로 먼저 흐름을 바꿉니다. 직접 득점의 45.5%는 스매시지만, 긍정적 전환의 30.1%는 네트 샷에서 나옵니다.' },
            { name: '미드코트 4구 결정구 — 실수 56.4% 줄이기', sets: '12구 × 3세트',
              how: '네트 샷으로 상대를 끌어낸 뒤 띄운 공을 미드코트에서 4구로 내려 칩니다. 직접 실패의 56.4%가 미드코트에서 나오므로, 무리하게 힘을 주지 말고 발을 멈춘 뒤 타점을 앞에 두고 정확히 내려 치세요.' }
          ]
        }
      }
    },
    guardDrills: {
      doubles: {
        name: '제자리 안정된 네트 리시브만 (강도 60% · 전위 점프 없음)',
        sets: { low: '6개 × 1세트', mid: '8개 × 1세트', high: '10개 × 1세트' },
        how: '컨디션이 낮거나 무릎·발목·허리·손목·어깨·팔꿈치가 아픈 날은 폭발적 전위 점프와 강한 드라이브는 빼고, 제자리에서 안정된 자세로 짧은 서브를 네트 앞으로 가볍게 받는 연습만 강도 60%로 합니다. 통증이 3/10을 넘으면 그 자리에서 멈추세요.'
      },
      singles: {
        name: '제자리 안정된 네트 리시브만 (강도 60% · 전위 점프 없음)',
        sets: { low: '6개 × 1세트', mid: '8개 × 1세트', high: '10개 × 1세트' },
        how: '컨디션이 낮거나 무릎·발목·허리·손목·어깨·팔꿈치가 아픈 날은 폭발적 전위 점프와 강한 드라이브는 빼고, 제자리에서 안정된 자세로 짧은 서브를 네트 앞으로 가볍게 받는 연습만 강도 60%로 합니다. 통증이 3/10을 넘으면 그 자리에서 멈추세요.'
      }
    }
  };
  var SERVE_RETURN_PRESS_STATS = {
    minutesSingles: SERVE_RETURN_PRESS.minutes.singles,
    minutesDoubles: SERVE_RETURN_PRESS.minutes.doubles,
    guardMinutesSingles: SERVE_RETURN_PRESS.guardMinutes.singles,
    guardMinutesDoubles: SERVE_RETURN_PRESS.guardMinutes.doubles,
    condGuardMax: SERVE_RETURN_PRESS.condGuardMax,
    guardSpeedPct: SERVE_RETURN_PRESS.guardSpeedPct,
    matches: 30,
    menRallies: 1241,
    womenRallies: 1251,
    netShotMenPct: 51.2,
    lobMenPct: 46.3,
    driveMenPct: 63.2,
    lobGapPctMin: 4,
    lobGapPctMax: 5,
    smashPointPct: 45.5,
    netPositiveTransitionPct: 30.1,
    midcourtErrorPct: 56.4,
    backcourtNegativePct: 40.0,
    tiers: 3, disciplines: 2, doiCount: 3, pmidCount: 1
  };
  SERVE_RETURN_PRESS.source = 'Gawin, Beyer & Seidler, International Journal of Performance Analysis in Sport 2013 (DOI: 10.1080/24748668.2013.11868694) · ' +
    'Carboch & Smoček, International Journal of Physical Education, Fitness & Sports 2020 (DOI: 10.34256/ijpefs2014) · ' +
    'Hammes & Link, Journal of Sports Sciences 2024 (DOI: 10.1080/02640414.2024.2323327, PMID 38477311)';
  SERVE_RETURN_PRESS.sourceShort = '참고 논문 · Gawin 2013 IJPAS (복식 상위권 빠른 두 발 출발·높은 타점·직선 팔) · ' +
    'Carboch & Smoček 2020 (30경기 남 1,241·여 1,251 랠리: 네트샷 51.2% vs 로브 46.3%, 드라이브 63.2%) · ' +
    'Hammes & Link 2024 J Sports Sci (스매시 45.5%·네트 샷 전환 30.1%·미드코트 실수 56.4%·백코트 부정 전환 40.0%)';

  /* 급수 → 서브 리시브·4구 단계 (low 초심~D조 / mid C~B조 / high A조~자강·선수부) */
  function serveReturnPressTierOf(level) {
    var tier = GRADE_TIER[gradeOf(level)];
    if (tier == null || tier < 0) return 'mid';
    if (tier <= 1) return 'low';
    if (tier <= 3) return 'mid';
    return 'high';
  }

  /* 종목 문자열 → 'doubles' | 'singles' */
  function serveReturnPressModeOf(discipline) {
    var s = String(discipline || '').toLowerCase();
    if (s.indexOf('단식') >= 0 || s.indexOf('single') >= 0) return 'singles';
    for (var i = 0; i < SERVE_RETURN_PRESS.doublesWords.length; i++) {
      if (s.indexOf(String(SERVE_RETURN_PRESS.doublesWords[i]).toLowerCase()) >= 0) return 'doubles';
    }
    return 'singles';
  }

  /* serveReturnPressGuide(entry, profile)
   *   entry: { weakness, note, plan, done, cond, intensity, pain, todayPains }
   *   profile: { level, discipline } (급수 문자열 하나만 넘겨도 됨)
   *   → { on, level:'weak'|'note'|'plan'|'base', title, label, minutes, tier, tierLabel, mode,
   *       disciplineLabel, guarded, why[], cue[], drills[], reason, advice, brief, short, line, guardLine,
   *       rehabLine, note, source, sourceShort, stats }
   * 약점·메모·훈련계획에 리시브·4구·전환·네트 샷·푸시·플랫 드라이브·짧은 서브 키워드가 있으면 weak/note/plan,
   * 없어도 base 단계 기본 접힘 카드로 열람합니다.
   * 컨디션 4 이하 또는 무릎·발목·허리·손목·어깨·팔꿈치 통증이면 폭발적 전위 점프·강한 드라이브를
   * 빼고 제자리 안정된 네트 리시브(강도 60%)로 제한합니다(guarded). */
  function serveReturnPressGuide(entry, profile) {
    entry = entry || {};
    var prof = guideProfileOf(profile);
    var tier = serveReturnPressTierOf(prof.level);
    var t = SERVE_RETURN_PRESS.tiers[tier];
    var weak = (entry.weakness || entry.weakSkills || []).filter(Boolean).map(String);
    var noteText = String(entry.note != null ? entry.note : (entry.text || ''));
    var planText = String(entry.plan != null ? entry.plan
      : (entry.trainingPlan != null ? entry.trainingPlan : (entry.trainPlan || '')));
    var cond = entry.cond == null || entry.cond === '' ? null : Number(entry.cond);
    var discipline = String(prof.discipline || entry.discipline || '');
    var mode = serveReturnPressModeOf(discipline);
    var disciplineLabel = mode === 'doubles' ? '복식' : '단식';
    var minutes = SERVE_RETURN_PRESS.minutes[mode];
    var pains = U.uniq((entry.pain || []).concat(entry.todayPains || []).filter(Boolean));
    var todayPains = (entry.todayPains || entry.pain || []).filter(Boolean);

    function wordIn(text, list) {
      for (var x = 0; x < list.length; x++) if (String(text).indexOf(list[x]) >= 0) return list[x];
      return '';
    }
    var weakHit = '';
    for (var i = 0; i < weak.length && !weakHit; i++) {
      var ww = wordIn(weak[i], SERVE_RETURN_PRESS.weakWords);
      if (ww) weakHit = weak[i];
    }
    var word = wordIn(noteText, SERVE_RETURN_PRESS.noteWords);
    var planWord = wordIn(planText, SERVE_RETURN_PRESS.planWords);
    var level = weakHit ? 'weak' : (word ? 'note' : (planWord ? 'plan' : 'base'));
    var on = true;

    var todayPain = '';
    SERVE_RETURN_PRESS.painAreas.forEach(function (p) { if (!todayPain && todayPains.indexOf(p) >= 0) todayPain = p; });
    var pastPain = '';
    SERVE_RETURN_PRESS.painAreas.forEach(function (p) { if (!pastPain && pains.indexOf(p) >= 0) pastPain = p; });
    var notePain = '';
    if (noteText) {
      for (var pa = 0; pa < SERVE_RETURN_PRESS.painAreas.length && !notePain; pa++) {
        var area = SERVE_RETURN_PRESS.painAreas[pa];
        var areaAt = noteText.indexOf(area);
        if (areaAt >= 0) {
          var around = noteText.slice(areaAt, areaAt + area.length + 6);
          if (/통증|아프|아파|아픈|뻐근|당김|당겨|쑤시/.test(around)) notePain = area;
        }
      }
    }
    var painHit = todayPain || notePain || pastPain;
    var lowCond = cond != null && cond <= SERVE_RETURN_PRESS.condGuardMax;
    var guarded = !!painHit || lowCond;

    var why = [];
    if (weakHit) why.push('약점 ' + weakHit);
    if (word) why.push('메모 ‘' + word + '’');
    if (planWord) why.push('훈련계획 ‘' + planWord + '’');
    if (painHit) why.push(painHit + ' 통증');
    if (lowCond) why.push('컨디션 ' + cond);

    var line = '국제대회 복식 분석에서 상위권 선수일수록 더 빠르게, 네트 가까이 높은 타점에서 두 발로 폭발적으로 출발해 팔을 셔틀 쪽으로 직선으로 뻗어 리시브했습니다. ' +
      '2017 세계선수권·전영오픈 30경기(남 1,241·여 1,251 랠리)를 분석한 결과 짧은 서브 리시브에서 로브는 네트 샷보다 효율이 4~5% 낮았고, 남성 기준 네트 샷 51.2% · 로브 46.3% · 드라이브 63.2%였습니다. ' +
      '2022 세계선수권 단식에서는 직접 득점의 45.5%가 스매시였지만 긍정적 흐름 전환의 30.1%는 네트 샷, 직접 실수의 56.4%는 미드코트, 부정적 전환의 40.0%는 백코트에서 나왔습니다.';
    var cue = [
      '① 짧은 서브를 습관적으로 띄우지 마세요 — 남성 네트 샷 51.2% vs 로브 46.3%로 로브는 효율이 4~5% 낮고, 드라이브는 63.2%로 가장 높았습니다.',
      '② 네트 가까이·높은 타점에서 두 발로 폭발적으로 출발하고, 팔을 셔틀 쪽으로 직선으로 뻗으세요.',
      '③ 첫 리시브는 네트 앞 샷·푸시·플랫 드라이브로 먼저 압박하세요 — 습관적인 로브 대신 앞에서 누르는 게 먼저입니다.',
      tier === 'low' ? '④ 초심~D조는 네트 위 10cm로 떨어지는 네트 샷·푸시부터 — 작은 발 하나로 방향을 정하고 첫 발을 빠르게 딛으세요.'
        : tier === 'mid' ? '④ C~B조는 높은 타점 직선 리시브로 네트 앞을 누르고, 상대가 띄우면 4구 후위 공격으로 연결하세요.'
          : '④ A조~자강·선수부는 두 발 폭발적 출발 + 직선·대각 방향 전환으로 4구 공격을 결정구로 가져가세요.',
      mode === 'doubles' ? '⑤ 복식은 높은 타점 직선 리시브 → 4구 후위 공격 연결이 핵심 — 앞 사람이 눌러 상대를 띄우게 만드세요.'
        : '⑤ 단식은 네트 앞 샷으로 상대를 끌어내 띄우게 만들고, 긍정적 전환(30.1%) 뒤 미드코트 4구로 마무리하세요. 직접 실수의 56.4%는 미드코트, 부정적 전환의 40.0%는 백코트에서 나옵니다.'
    ];
    if (guarded) {
      cue.push('오늘은 ' + (painHit ? painHit + ' 통증' : '컨디션 ' + cond) + '이 있어 폭발적 전위 점프·강한 드라이브는 빼고 제자리 안정된 네트 리시브 위주로 강도를 ' +
        SERVE_RETURN_PRESS.guardSpeedPct + '%로 낮춥니다.' + (painHit ? ' ' + PAIN_RULE.stop : '') + ' 통증이 3/10을 넘으면 멈추세요.');
    }

    var d = t[mode];
    var drills, advice, label, guardLine, rehabLine, brief;
    if (guarded) {
      var gd = SERVE_RETURN_PRESS.guardDrills[mode];
      drills = [{ name: gd.name, sets: gd.sets[tier] || gd.sets.mid, how: gd.how }];
      minutes = SERVE_RETURN_PRESS.guardMinutes[mode];
      advice = '오늘은 ' + drills[0].name + ' ' + drills[0].sets + ' — 제자리 안정된 네트 리시브, 통증 3/10 넘으면 멈추기.';
      label = '가드 · 제자리 네트 리시브 · 약 ' + minutes + '분';
      guardLine = '오늘은 ' + (painHit ? painHit + ' 통증' : '컨디션 ' + cond) + '이 있어 폭발적 전위 점프·강한 드라이브는 빼고 제자리 안정된 네트 리시브 위주로 강도를 ' +
        SERVE_RETURN_PRESS.guardSpeedPct + '%로 낮춥니다.' + (painHit ? ' ' + PAIN_RULE.stop : '');
      rehabLine = '서브 리시브 — 오늘은 강도 ' + SERVE_RETURN_PRESS.guardSpeedPct + '% 제자리 네트 리시브 ' + drills[0].sets + '만.';
      brief = '서브 리시브 — 강도 ' + SERVE_RETURN_PRESS.guardSpeedPct + '% · 제자리 네트 리시브 · ' + t.label + ' · ' + drills[0].sets + '.';
    } else {
      drills = d.drills.map(function (x) { return { name: x.name, sets: x.sets, how: x.how }; });
      advice = d.advice;
      label = (mode === 'doubles' ? '높은 타점 직선 리시브 · 4구 후위 공격' : '네트 앞 전환 · 미드코트 4구') + ' · 약 ' + minutes + '분';
      guardLine = '';
      rehabLine = '서브 리시브 — ' + drills[0].name + ' ' + drills[0].sets + ' → ' + (mode === 'doubles' ? '4구 후위 공격 연결.' : '미드코트 4구 마무리.');
      brief = '서브 리시브 — ' + (mode === 'doubles' ? '높은 타점 직선 리시브·4구 후위 공격' : '네트 앞 전환·미드코트 4구') +
        ' · ' + t.label + ' · ' + drills[0].sets + '.';
    }

    var trigger = level === 'weak' ? '오늘 약점으로 ‘' + weakHit + '’를 골랐어요.'
      : level === 'note' ? '오늘 메모에 ‘' + word + '’라고 적었어요.'
        : level === 'plan' ? '오늘 훈련계획에 ‘' + planWord + '’가 들어 있어요.'
          : '오늘은 서브 리시브 메모가 없어 기본 서브 리시브 가이드로 보여요.';
    var reason = trigger + ' ' + line;

    return {
      on: true,
      level: level,
      title: SERVE_RETURN_PRESS.title,
      label: label,
      minutes: minutes,
      tier: tier,
      tierLabel: t.label,
      mode: mode,
      disciplineLabel: disciplineLabel,
      guarded: guarded,
      why: why,
      cue: cue,
      drills: drills,
      reason: reason,
      advice: advice,
      brief: brief,
      short: brief,
      line: guarded
        ? '오늘은 제자리 안정된 네트 리시브로 강도를 줄입니다 — 폭발적 전위 점프·강한 드라이브는 쉬고, 네트 앞에서 안정된 자세를 유지하세요.'
        : d.line,
      guardLine: guardLine,
      rehabLine: rehabLine,
      note: '논문들은 국제대회 상위권 경기 분석이라 동호인 경기에서는 수치가 조금 다를 수 있어요. ' +
        '짧은 서브를 띄우지 말고 네트 앞에서 먼저 누르되, 무릎·발목·허리·손목·어깨·팔꿈치가 아프면 강도를 낮추고 통증이 3/10을 넘으면 멈추세요.',
      source: SERVE_RETURN_PRESS.source,
      sourceShort: SERVE_RETURN_PRESS.sourceShort,
      stats: SERVE_RETURN_PRESS_STATS
    };
  }

  /* ---------- 팔꿈치 외측 보호 · 테니스 엘보 & 전완 신장성 강화 — 예방·상세·통증·급성 4분기 + 급수 3단계 (bm-v1.219.0) ----------
   * [SOD11] Söderberg, Grooten & Äng (2011), Scand J Med Sci Sports 21(6):797-803
   *   (DOI: 10.1111/j.1600-0838.2011.01317.x, PMID 21496112) — 외측상과염 성인 42명 RCT:
   *   6주 일일 홈 신장성 손목 신전근 운동 + 전완 밴드 vs 밴드 단독. 완료 37명(88%), 종료 시점
   *   무통 악력 p = 0.025 · 손목 신전근력 p < 0.001 향상, 외측상과염 환자 비율 p = 0.035 감소
   *   (주관적 통증 VAS에는 군 간 차이 없음).
   * [CUL13] Cullinane, Boocock & Trevelyan (2013), Clin Rehabil (DOI: 10.1177/0269215513491974,
   *   PMID 23881334) — 체계적 문헌고찰 12편(RCT 8편, n = 334): 다학제 프로그램 안에
   *   신장성 운동·스트레칭·그립/인체공학 점검을 함께 넣도록 권고.
   * [ROS14] Rossi, Vigouroux, Barla & Berton (2014), Scand J Med Sci Sports (DOI: 10.1111/sms.12204,
   *   PMID 24646202) — 피로·비피로 모두 손에 맞는 적정 그립 직경이 악력과 신전근 건 부하를 낮춤.
   * 분기: prevent(일반 — 6주 코스 신장성·스트레칭·그립 점검) /
   *   detail(팔꿈치·외측·테니스 엘보·전완 키워드 상세 루틴) /
   *   pain(오늘 팔꿈치 통증 또는 메모 통증 — 강한 스매시·백핸드 강타·풀파워 드라이브 제외, 가벼운 신장성·스트레칭) /
   *   acute(외측상과 욱신거림·물건 들기·악력 통증 → 오늘 훈련 중단·정형외과 진료).
   * 가드: 컨디션 4 이하 또는 통증 보호 시 강한 스윙·무거운 신장성 무게를 빼고 가벼운 신장성·스트레칭(강도 60%)으로 전환.
   * 노출: prevent 기본 접힘 카드는 진단 줄을 늘리지 않고 카드로만, detail 이상은 진단 줄.
   * 같은 입력이면 항상 같은 결과(순수 함수). */
  var ELBOW_LATERAL_LOAD = {
    title: '팔꿈치 외측 보호 · 테니스 엘보 & 전완 신장성 강화',
    label: '6주 코스 · 매일 약 8분',
    minutes: 8,
    detailMinutes: 10,
    painMinutes: 6,
    lightMinutes: 6,
    painSafeMax: 3,
    condGuardMax: 4,
    guardSpeedPct: 60,
    weeks: 6,
    perWeekLabel: '6주 코스',
    words: ['팔꿈치', '외측상과', '외측 상과', '테니스 엘보', '테니스엘보', '라켓 엘보', '라켓엘보', '전완', '손목 신전', '손목신전', '신장성', '그립 두께', '그립두께', '악력'],
    elbowWords: ['팔꿈치', '외측상과', '외측 상과', '테니스 엘보', '테니스엘보', '라켓 엘보', '라켓엘보', '전완', '손목 신전', '손목신전', '악력'],
    painWords: ['통증', '아파', '아프', '아픈', '뻐근', '찌릿', '쑤시', '당김', '당겨'],
    acuteWords: ['욱신', '물건 들', '물건들', '악력이 아', '악력 통증', '악력통증', '손을 못', '팔이 안 올', '주전자', '문고리', '병뚜껑', '컵을 못'],
    painAreas: ['팔꿈치'],
    tiers: {
      low: {
        label: '초심~D조',
        eccentric: '신장성 손목 신전 15회 × 2세트 (0.5L 물병)',
        detailEccentric: '신장성 손목 신전 15회 × 3세트 (0.5L 물병)',
        eccentricHow: '책상 끝에 팔뚝을 올리고 손등이 위로 보게 물병을 잡습니다. 반대 손으로 물병을 들어 올린 뒤, 아픈 쪽 손목으로 3초에 걸쳐 천천히 내립니다. 올리는 건 반대 손으로, 내리는 것만 천천히 15회 — 통증이 3/10을 넘으면 무게를 빼고 멈추세요.',
        stretch: '전완 손목 굴곡·신전 스트레칭 20초 × 좌우 2회',
        stretchHow: '팔을 앞으로 뻗어 손바닥을 아래로 돌린 뒤 반대 손으로 손끝을 부드럽게 당겨 전완 바깥을 20초, 손바닥을 위로 돌려 안쪽을 20초 늘립니다. 좌우 2회씩, 통증 3/10 이하로만 하세요.',
        grip: '그립 두께 점검 — 손에 맞는 적정 두께로',
        gripHow: '손가락이 그립에 닿을 듯 말 듯 감기는 두께가 적정입니다. 너무 얇으면 쥐는 힘이 과해지고, 너무 굵으면 손목으로 힘을 쓰게 됩니다. 오버그립을 한 겹 더 감거나 덜어 손에 맞는지 확인하세요.',
        band: '전완 스트랩·테니스 엘보 밴드 점검',
        bandHow: '밴드는 팔꿈치 뼈(외측상과)보다 2~3cm 아래 전완 근육 위에 아프지 않게 조입니다. 하루 종일 조이지 말고 라켓 잡을 때만 착용하세요.'
      },
      mid: {
        label: 'C~B조',
        eccentric: '신장성 손목 신전 15회 × 3세트 (0.5~1kg)',
        detailEccentric: '신장성 손목 신전 15회 × 3세트 + 3초 내리기 (0.5~1kg)',
        eccentricHow: '책상 끝에 팔뚝을 올리고 손등이 위로 보게 아령(0.5~1kg)이나 물병을 잡습니다. 반대 손으로 들어 올린 뒤 아픈 쪽 손목으로 3초에 걸쳐 천천히 내리기를 15회 × 3세트. 내리는 속도가 빠르면 효과가 없으니 3초를 세면서 하세요.',
        stretch: '전완 손목 굴곡·신전 스트레칭 30초 × 좌우 2세트',
        stretchHow: '팔을 앞으로 뻗어 손바닥을 아래로 돌린 뒤 반대 손으로 손끝을 당겨 전완 바깥을 30초, 손바닥을 위로 돌려 안쪽을 30초 늘립니다. 좌우 2세트, 통증 3/10 이하로만.',
        grip: '그립 두께 점검 — 손에 맞는 적정 두께로',
        gripHow: '손가락이 그립에 닿을 듯 말 듯 감기는 두께가 적정입니다. 너무 얇으면 쥐는 힘이 과해지고, 너무 굵으면 손목으로 힘을 쓰게 됩니다. 오버그립을 한 겹 더 감거나 덜어 손에 맞는지 확인하세요.',
        band: '전완 스트랩·테니스 엘보 밴드 점검',
        bandHow: '밴드는 팔꿈치 뼈(외측상과)보다 2~3cm 아래 전완 근육 위에 아프지 않게 조입니다. 하루 종일 조이지 말고 라켓 잡을 때만 착용하세요.'
      },
      high: {
        label: 'A조~자강·선수부',
        eccentric: '신장성 손목 신전 15회 × 3세트 (1~1.5kg)',
        detailEccentric: '신장성 손목 신전 15회 × 3세트 + 리버스 손목컬 15회 × 2세트',
        eccentricHow: '책상 끝에 팔뚝을 올리고 손등이 위로 보게 아령(1~1.5kg)을 잡습니다. 반대 손으로 들어 올린 뒤 아픈 쪽 손목으로 3초에 걸쳐 천천히 내리기를 15회 × 3세트. 여유가 있으면 손등을 위로 올리는 리버스 손목컬도 15회 × 2세트 — 통증 3/10을 넘으면 무게를 빼세요.',
        stretch: '전완 손목 굴곡·신전 스트레칭 30초 × 좌우 2세트',
        stretchHow: '팔을 앞으로 뻗어 손바닥을 아래로 돌린 뒤 반대 손으로 손끝을 당겨 전완 바깥을 30초, 손바닥을 위로 돌려 안쪽을 30초 늘립니다. 좌우 2세트, 통증 3/10 이하로만.',
        grip: '그립 두께 점검 — 손에 맞는 적정 두께로',
        gripHow: '손가락이 그립에 닿을 듯 말 듯 감기는 두께가 적정입니다. 너무 얇으면 쥐는 힘이 과해지고, 너무 굵으면 손목으로 힘을 쓰게 됩니다. 오버그립을 한 겹 더 감거나 덜어 손에 맞는지 확인하세요.',
        band: '전완 스트랩·테니스 엘보 밴드 점검',
        bandHow: '밴드는 팔꿈치 뼈(외측상과)보다 2~3cm 아래 전완 근육 위에 아프지 않게 조입니다. 하루 종일 조이지 말고 라켓 잡을 때만 착용하세요.'
      }
    },
    lightSteps: [
      { name: '오늘은 강한 스매시·백핸드 강타·드라이브·무거운 신장성 무게는 쉬기',
        how: '컨디션이 4 이하인 날은 풀파워 스매시와 백핸드 강타, 강한 드라이브, 무거운 신장성 무게를 빼고 다음 훈련으로 미룹니다.' },
      { name: '가벼운 신장성 손목 신전 15회 × 2세트 (0.5L 물병 · 강도 60%)',
        how: '책상 끝에 팔뚝을 올리고 물병을 반대 손으로 들어 올린 뒤 아픈 쪽 손목으로 3초에 걸쳐 천천히 내리기만 15회 × 2세트. 강도 60%로 가볍게 하고 통증이 3/10을 넘으면 멈추세요.' },
      { name: '전완 손목 굴곡·신전 스트레칭 20초 × 좌우 2회',
        how: '팔을 앞으로 뻗어 손바닥을 아래로 돌린 뒤 반대 손으로 손끝을 당겨 전완 바깥을 20초, 손바닥을 위로 돌려 안쪽을 20초 늘립니다. 좌우 2회씩, 통증 3/10 이하로만.' },
      { name: '그립 두께·밴드 점검 — 통증 3/10 넘으면 바로 멈추기',
        how: '손가락이 감기는 적정 그립 두께인지 확인하고, 밴드는 팔꿈치 뼈 2~3cm 아래 전완 근육 위에 아프지 않게 착용하세요. 오늘은 이 범위에서만 하고 통증이 3/10을 넘으면 멈춥니다.' }
    ],
    painSteps: [
      { name: '오늘은 강한 스매시·백핸드 강타·풀파워 드라이브 제외',
        how: '팔꿈치 바깥이 아프거나 뻐근한 날은 강한 스매시, 백핸드 강타, 풀파워 드라이브를 빼세요. 통증이 있는 동작은 참지 말고 멈춥니다.' },
      { name: '가벼운 신장성 손목 신전 — 통증 3/10 이하 15회 × 2세트 (0.5L 물병)',
        how: '책상 끝에 팔뚝을 올리고 물병을 반대 손으로 들어 올린 뒤 아픈 쪽 손목으로 3초에 걸쳐 천천히 내리기 15회 × 2세트. 통증이 3/10을 넘으면 그 자리에서 멈추세요.' },
      { name: '전완 손목 굴곡·신전 스트레칭 20초 × 좌우 2회',
        how: '팔을 앞으로 뻗어 손바닥을 아래로 돌린 뒤 반대 손으로 손끝을 부드럽게 당겨 전완 바깥을 20초, 손바닥을 위로 돌려 안쪽을 20초 늘립니다. 세게 당기지 말고 좌우 2회씩만.' },
      { name: '그립 두께·밴드 점검 · 통증 3/10 넘으면 중단',
        how: '손가락이 감기는 적정 그립 두께인지 확인하고, 밴드는 팔꿈치 뼈 2~3cm 아래 전완 근육 위에 아프지 않게 착용하세요. 통증이 3/10을 넘거나 물건 들기·악력에서 아프면 훈련을 멈추고 진료를 먼저 받으세요.' }
    ],
    acuteSteps: [
      { name: '오늘 훈련 즉시 중단 — 스매시·백핸드 강타·드라이브 모두 쉬기',
        how: '팔꿈치 바깥(외측상과)이 욱신거리거나 물건 들기·악력에서 아프면 오늘 라켓을 잡지 않습니다. 아픈 팔로 버티거나 억지로 스트레칭하지 마세요.' },
      { name: '그립 쥐는 동작 최소화 — 물건 들기·주전자·문고리 조심',
        how: '물건을 쥐거나 돌릴 때 팔꿈치 바깥이 아프면 반대 손을 쓰거나 두 손으로 들어 무게를 나누세요. 그립을 오래 쥐는 일도 오늘은 피합니다.' },
      { name: '가볍게 냉찜질 — 10분 안팎, 피부에 직접 대지 않기',
        how: '얼음주머니를 수건에 싸서 팔꿈치 바깥에 10분 정도 올립니다. 통증이 가라앉는 데 도움이 되고, 뜨겁게 하거나 세게 주무르지는 마세요.' },
      { name: '정형외과 진료 — 물건 들기·악력 통증이 이어지면 확인 받기',
        how: '물건 들기나 악력에서 아프거나 욱신거림이 2주 넘게 이어지면 정형외과에서 확인을 받으세요. 가벼운 통증만 있고 3/10 이하로 내려오면 신장성 손목 신전 15회 × 2세트부터 다시 시작합니다.' }
    ]
  };
  var ELBOW_LATERAL_LOAD_STATS = {
    minutes: ELBOW_LATERAL_LOAD.minutes,
    detailMinutes: ELBOW_LATERAL_LOAD.detailMinutes,
    painMinutes: ELBOW_LATERAL_LOAD.painMinutes,
    lightMinutes: ELBOW_LATERAL_LOAD.lightMinutes,
    painSafeMax: ELBOW_LATERAL_LOAD.painSafeMax,
    condGuardMax: ELBOW_LATERAL_LOAD.condGuardMax,
    guardSpeedPct: ELBOW_LATERAL_LOAD.guardSpeedPct,
    weeks: ELBOW_LATERAL_LOAD.weeks,
    rctN: 42, completedN: 37, completedPct: 88,
    gripP: 0.025, extensorP: 0.001, casesP: 0.035,
    reviewStudies: 12, reviewRcts: 8, reviewN: 334,
    eccentricReps: 15,
    steps: 4, detailSteps: 4, painSteps: 4, lightSteps: 4, acuteSteps: 4,
    tiers: 3, doiCount: 3, pmidCount: 3
  };
  ELBOW_LATERAL_LOAD.source = 'Söderberg, Grooten & Äng, Scandinavian Journal of Medicine & Science in Sports 2011 (DOI: 10.1111/j.1600-0838.2011.01317.x, PMID 21496112) · ' +
    'Cullinane, Boocock & Trevelyan, Clinical Rehabilitation 2013 (DOI: 10.1177/0269215513491974, PMID 23881334) · ' +
    'Rossi, Vigouroux, Barla & Berton, Scandinavian Journal of Medicine & Science in Sports 2014 (DOI: 10.1111/sms.12204, PMID 24646202)';
  ELBOW_LATERAL_LOAD.sourceShort = '참고 논문 · Söderberg 2011 Scand J Med Sci Sports (6주 일일 신장성 RCT n=42·완료 37: 무통 악력·손목 신전근력 향상·환자 비율 감소) · ' +
    'Cullinane 2013 Clin Rehabil (12편·RCT 8편·n=334: 다학제 프로그램 내 신장성 운동) · ' +
    'Rossi 2014 (적정 그립 직경이 악력·신전근 건 부하 감소)';

  /* 급수 → 팔꿈치 외측 단계 (low 초심~D조 / mid C~B조 / high A조~자강·선수부) */
  function elbowLateralTierOf(level) {
    var tier = GRADE_TIER[gradeOf(level)];
    if (tier == null || tier < 0) return 'mid';
    if (tier <= 1) return 'low';
    if (tier <= 3) return 'mid';
    return 'high';
  }

  /* elbowLateralGuide(entry, profile)
   *   entry: { weakness, note, plan, done, cond, intensity, pain, todayPains }
   *   → { on, level:'acute'|'pain'|'detail'|'prevent', title, label, minutes, tier, tierLabel, guarded,
   *       perWeekLabel, why[], steps[], cue[], reason, advice, brief, short, line, guardLine, rehabLine,
   *       note, source, sourceShort, stats }
   * 일반 상태는 6주 코스 예방 루틴(prevent).
   * 팔꿈치·외측·테니스 엘보·전완·손목 신전·악력 키워드가 있으면 상세 루틴(detail).
   * 오늘 팔꿈치 통증이나 메모의 통증·뻐근·찌릿은 pain(guarded): 강한 스매시·백핸드 강타·풀파워 드라이브 제외.
   * 욱신거림·물건 들기·악력 통증은 acute(guarded): 오늘 훈련 중단·정형외과 진료.
   * 컨디션 4 이하도 강한 스윙·무거운 신장성 무게를 빼고 가벼운 신장성·스트레칭(강도 60%)으로 전환(guarded). */
  function elbowLateralGuide(entry, profile) {
    entry = entry || {};
    var prof = guideProfileOf(profile);
    var tier = elbowLateralTierOf(prof.level);
    var t = ELBOW_LATERAL_LOAD.tiers[tier];
    var weak = (entry.weakness || entry.weakSkills || []).filter(Boolean).map(String);
    var done = (entry.done || []).filter(Boolean).map(String);
    var noteText = String(entry.note != null ? entry.note : (entry.text || ''));
    var planText = String(entry.plan != null ? entry.plan
      : (entry.trainingPlan != null ? entry.trainingPlan : (entry.trainPlan || '')));
    var pains = (entry.pain || []).filter(Boolean).map(String);
    var todayPains = (entry.todayPains || entry.pain || []).filter(Boolean).map(String);
    var painAll = U.uniq(pains.concat(todayPains));
    var cond = entry.cond == null || entry.cond === '' ? null : Number(entry.cond);

    function wordIn(text, list) {
      for (var x = 0; x < list.length; x++) if (String(text).indexOf(list[x]) >= 0) return list[x];
      return '';
    }
    function areaIn(list) {
      for (var x = 0; x < list.length; x++) {
        if (ELBOW_LATERAL_LOAD.painAreas.indexOf(String(list[x])) >= 0) return String(list[x]);
      }
      return '';
    }
    var todayElbow = areaIn(todayPains);
    var pastElbow = areaIn(painAll);
    var noteWord = wordIn(noteText, ELBOW_LATERAL_LOAD.words);
    var elbowNote = wordIn(noteText, ELBOW_LATERAL_LOAD.elbowWords);
    var weakWord = '';
    for (var i = 0; i < weak.length && !weakWord; i++) {
      var ww = wordIn(weak[i], ELBOW_LATERAL_LOAD.words);
      if (ww) weakWord = weak[i];
    }
    var doneWord = '';
    for (var d = 0; d < done.length && !doneWord; d++) {
      var dd = wordIn(done[d], ELBOW_LATERAL_LOAD.words);
      if (dd) doneWord = done[d];
    }
    var planWord = wordIn(planText, ELBOW_LATERAL_LOAD.words);
    var acuteWord = wordIn(noteText, ELBOW_LATERAL_LOAD.acuteWords);
    var painWord = wordIn(noteText, ELBOW_LATERAL_LOAD.painWords);

    var context = !!todayElbow || !!pastElbow || !!noteWord || !!weakWord || !!doneWord || !!planWord;
    var acute = !!acuteWord && (!!elbowNote || !!todayElbow || !!pastElbow || !!(noteWord && noteWord !== '그립'));
    var painNow = !acute && (!!todayElbow || (!!context && !!painWord));
    var detail = !acute && !painNow && (!!pastElbow || !!noteWord || !!weakWord || !!doneWord || !!planWord);
    var lowCond = cond != null && cond <= ELBOW_LATERAL_LOAD.condGuardMax;
    var level = acute ? 'acute' : (painNow ? 'pain' : (detail ? 'detail' : 'prevent'));
    var guarded = acute || painNow || lowCond;
    var minutes = acute ? 0
      : (painNow || lowCond) ? ELBOW_LATERAL_LOAD.painMinutes
        : (detail ? ELBOW_LATERAL_LOAD.detailMinutes : ELBOW_LATERAL_LOAD.minutes);

    var why = [];
    if (todayElbow) why.push('오늘 ' + todayElbow + ' 통증');
    else if (pastElbow) why.push('최근 일지 ' + pastElbow + ' 통증');
    if (noteWord && (acuteWord || painWord)) why.push('메모 ‘' + noteWord + '’');
    else if (noteWord) why.push('메모 ‘' + noteWord + '’');
    if (acuteWord && why.indexOf('메모 ‘' + (noteWord || acuteWord) + '’') < 0) why.push('메모 ‘' + acuteWord + '’');
    else if (painWord && noteWord && why.indexOf('메모 ‘' + noteWord + '’') < 0) why.push('메모 ‘' + painWord + '’');
    if (weakWord) why.push('약점 ' + weakWord);
    if (doneWord) why.push('완료훈련 ' + doneWord);
    if (planWord) why.push('훈련계획 ‘' + planWord + '’');
    if (lowCond) why.push('컨디션 ' + cond);

    var line = '테니스 엘보(팔꿈치 바깥쪽이 아픈 것) 성인 42명을 대상으로 한 무작위 대조시험에서 6주 동안 매일 신장성 손목 신전근 운동과 전완 밴드를 함께 하자 완료한 37명의 무통 악력과 손목 신전근력이 유의하게 향상되고 환자 비율이 줄었습니다. ' +
      '12편(무작위 대조시험 8편, 334명)을 모은 체계적 문헌고찰도 다학제 재활 안에 신장성 운동을 함께 넣도록 권고했고, ' +
      '그립 직경 연구는 피로 여부와 상관없이 손에 맞는 적정 그립 두께가 악력과 신전근 건 부하를 낮춘다고 보고했습니다.';
    var cue = [
      '① 외측상과(팔꿈치 바깥쪽)가 욱신거리거나 물건 들기·악력에서 아프면 그날은 훈련을 멈추고 정형외과 진료를 먼저 받으세요.',
      '② 신장성 손목 신전 — 물병·아령을 반대 손으로 들어 올리고 아픈 쪽 손목으로 3초에 걸쳐 천천히 내리기만 합니다.',
      '③ 6주 동안 매일, 통증 3/10 이하에서 — 내리는 속도가 빠르면 효과가 없으니 천천히가 핵심입니다.',
      '④ 그립 두께가 너무 얇거나 굵으면 악력 과부하 — 손가락이 감기는 적정 두께로 바꾸고, 밴드는 팔꿈치 뼈 2~3cm 아래 전완 근육 위에.',
      tier === 'low' ? '⑤ 초심~D조는 0.5L 물병으로 15회 × 2세트부터 — 3초 내리기만 지켜도 충분합니다.'
        : tier === 'mid' ? '⑤ C~B조는 0.5~1kg으로 15회 × 3세트 + 전완 스트레칭 30초 × 2세트로 올리세요.'
          : '⑤ A조~자강·선수부는 1~1.5kg 15회 × 3세트, 여유가 있으면 리버스 손목컬 15회 × 2세트를 더하세요.'
    ];
    if (guarded && !acute) {
      var cueWord = noteWord || painWord;
      var cueLead = painNow
        ? (todayElbow ? '오늘 ' + todayElbow + ' 통증이 있어' : '메모의 ‘' + cueWord + '’' + withJosa(cueWord, '이', '가') + ' 있어')
        : '컨디션 ' + cond + '이라';
      cue.push('오늘은 ' + cueLead + ' 강한 스매시·백핸드 강타·풀파워 드라이브는 빼고 가벼운 신장성 손목 신전·전완 스트레칭으로 강도를 ' +
        ELBOW_LATERAL_LOAD.guardSpeedPct + '%로 낮춥니다. 통증이 ' + ELBOW_LATERAL_LOAD.painSafeMax + '/10을 넘으면 그 자리에서 멈추세요.');
    }

    if (acute) {
      var aSteps = ELBOW_LATERAL_LOAD.acuteSteps.map(function (s) { return { name: s.name, how: s.how }; });
      var aTrigger = todayElbow ? '오늘 ' + withJosa(todayElbow, '을', '를') + ' 아픈 부위로 남겼어요.'
        : '메모에 ‘' + (acuteWord || noteWord) + '’라고 적었어요.';
      return {
        on: true,
        level: level,
        title: ELBOW_LATERAL_LOAD.title,
        label: '급성 — 오늘 훈련 중단 · 정형외과 진료',
        minutes: 0,
        tier: tier,
        tierLabel: t.label,
        guarded: true,
        perWeekLabel: ELBOW_LATERAL_LOAD.perWeekLabel,
        why: why,
        steps: aSteps,
        cue: cue,
        reason: aTrigger + ' 외측상과 욱신거림과 물건 들기·악력 통증은 훈련보다 보호가 먼저예요. 오늘은 라켓을 쉬고 정형외과 진료를 받으세요.',
        advice: '오늘은 훈련 중단 — 외측상과 욱신거림·물건 들기·악력 통증이 있으면 정형외과 진료 먼저.',
        brief: '팔꿈치 외측 급성 — 오늘 훈련 중단, 물건 들기·악력 통증 시 정형외과 진료.',
        short: '팔꿈치 외측 급성 — 오늘 훈련 중단, 물건 들기·악력 통증 시 정형외과 진료.',
        line: line,
        guardLine: (todayElbow ? '오늘 ' + todayElbow + ' 통증이 있어'
          : '메모 ‘' + (acuteWord || noteWord) + '’' + withJosa(acuteWord || noteWord, '이', '가') + ' 있어') +
          ' 오늘은 스매시·백핸드 강타·드라이브를 즉시 중단합니다. ' + PAIN_RULE.stop +
          ' 물건 들기·악력에서 아프면 정형외과 진료를 받으세요.',
        rehabLine: '팔꿈치 외측 급성 — 오늘 훈련 중단, 물건 들기·악력 통증 시 정형외과 진료.',
        note: '욱신거림이나 물건 들기·악력 통증이 있으면 억지로 스트레칭하거나 주무르지 마세요. 가벼운 통증만 있고 ' +
          ELBOW_LATERAL_LOAD.painSafeMax + '/10 이하로 내려오면 신장성 손목 신전 15회 × 2세트부터 다시 시작합니다.',
        source: ELBOW_LATERAL_LOAD.source,
        sourceShort: ELBOW_LATERAL_LOAD.sourceShort,
        stats: ELBOW_LATERAL_LOAD_STATS
      };
    }

    if (painNow) {
      var pSteps = ELBOW_LATERAL_LOAD.painSteps.map(function (s) { return { name: s.name, how: s.how }; });
      var pNoteBase = '메모에 ‘' + (noteWord || painWord) + '’';
      var pTrigger = todayElbow ? '오늘 ' + withJosa(todayElbow, '을', '를') + ' 아픈 부위로 남겼어요.'
        : withJosa(pNoteBase, '이', '가') + ' 적혀 있어요.';
      return {
        on: true,
        level: level,
        title: ELBOW_LATERAL_LOAD.title,
        label: '통증 — 가벼운 신장성·스트레칭 · 약 ' + ELBOW_LATERAL_LOAD.painMinutes + '분',
        minutes: ELBOW_LATERAL_LOAD.painMinutes,
        tier: tier,
        tierLabel: t.label,
        guarded: true,
        perWeekLabel: ELBOW_LATERAL_LOAD.perWeekLabel,
        why: why,
        steps: pSteps,
        cue: cue,
        reason: pTrigger + ' 팔꿈치 외측 통증·뻐근함이 있을 때는 강한 스매시와 백핸드 강타, 풀파워 드라이브를 피하고 통증 없는 범위의 가벼운 신장성 손목 신전과 전완 스트레칭으로 지켜 주는 게 먼저예요.',
        advice: '오늘은 강한 스매시·백핸드 강타·풀파워 드라이브 제외 — 통증 3/10 이하 가벼운 신장성 손목 신전 15회 × 2세트 + 전완 스트레칭.',
        brief: '팔꿈치 외측 통증 — 강한 스매시·백핸드·드라이브 제외, 통증 3/10 이하 가벼운 신장성·스트레칭 · 약 ' + ELBOW_LATERAL_LOAD.painMinutes + '분.',
        short: '팔꿈치 외측 통증 — 강한 스매시·백핸드·드라이브 제외, 통증 3/10 이하 가벼운 신장성·스트레칭.',
        line: line,
        guardLine: (todayElbow ? '오늘 ' + todayElbow + ' 통증으로'
          : '메모의 ‘' + (noteWord || painWord) + '’' + withJosa(noteWord || painWord, '으로', '로')) +
          ' 오늘은 강한 스매시·백핸드 강타·풀파워 드라이브를 제외하고 가벼운 신장성 손목 신전·전완 스트레칭만 합니다. ' + PAIN_RULE.stop +
          ' 통증이 3/10을 넘으면 그 자리에서 멈추세요.',
        rehabLine: '팔꿈치 외측 통증 — 오늘은 강한 스매시·백핸드·드라이브 제외, 가벼운 신장성·스트레칭만.',
        note: '통증이 있는 날은 무게를 욕심내지 말고 통증 3/10 이하에서만 하세요. ' +
          '통증이 3/10을 넘거나 물건 들기·악력에서 아프면 훈련을 멈추고 진료를 먼저 받으세요.',
        source: ELBOW_LATERAL_LOAD.source,
        sourceShort: ELBOW_LATERAL_LOAD.sourceShort,
        stats: ELBOW_LATERAL_LOAD_STATS
      };
    }

    var light = lowCond;
    var steps;
    if (light) {
      steps = ELBOW_LATERAL_LOAD.lightSteps.map(function (s) { return { name: s.name, how: s.how }; });
    } else {
      steps = [
        { name: detail ? t.detailEccentric : t.eccentric, how: t.eccentricHow },
        { name: t.stretch, how: t.stretchHow },
        { name: t.grip, how: t.gripHow },
        { name: t.band, how: t.bandHow }
      ];
    }
    var trigger2 = weakWord ? '오늘 약점으로 ‘' + weakWord + '’를 골랐어요.'
      : noteWord ? '오늘 메모에 ‘' + noteWord + '’라고 적었어요.'
        : pastElbow ? '최근 일지에서 ' + withJosa(pastElbow, '을', '를') + ' 아픈 부위로 남겼어요.'
          : doneWord ? '오늘 완료훈련에 ‘' + doneWord + '’를 넣었어요.'
            : planWord ? '오늘 훈련계획에 ‘' + planWord + '’가 들어 있어요.'
              : '오늘은 팔꿈치 메모가 없어요.';
    var reason = trigger2 + (light
      ? ' 컨디션이 ' + ELBOW_LATERAL_LOAD.condGuardMax + ' 이하라 강한 스매시·드라이브·무거운 신장성 무게를 빼고 가벼운 신장성 손목 신전·전완 스트레칭으로 강도를 ' + ELBOW_LATERAL_LOAD.guardSpeedPct + '%로 낮춥니다.'
      : detail ? ' 팔꿈치 외측 키워드가 있어 4단계 상세 루틴으로 — 신장성 손목 신전·전완 스트레칭에 그립 두께와 밴드 점검까지 더합니다.'
        : ' 테니스 엘보 연구에서 6주 일일 신장성 손목 신전근 운동이 무통 악력·손목 신전근력을 올렸어요. 6주 코스 예방 루틴으로 미리 지켜 두는 게 좋아요.');
    var advice = light
      ? '오늘은 컨디션 ' + cond + '이라 강한 스매시·드라이브·무거운 무게는 빼고 가벼운 신장성 손목 신전 15회 × 2세트·전완 스트레칭만 — 통증 3/10 넘으면 멈추기.'
      : detail ? '상세 루틴 4단계 — ' + t.detailEccentric + '부터. 전완 스트레칭·그립 두께 점검·밴드.'
        : '6주 코스 — ' + t.eccentric + '부터. 전완 스트레칭·그립 두께 점검·밴드.';
    var brief = light
      ? '팔꿈치 외측 가드 — 컨디션 ' + cond + ' · 강한 스매시·드라이브 제외, 가벼운 신장성·스트레칭.'
      : detail ? '테니스 엘보 상세 — ' + t.detailEccentric + ' · 전완 스트레칭·그립 두께·밴드.'
        : '테니스 엘보 예방 — 6주 코스 · 매일 약 ' + ELBOW_LATERAL_LOAD.minutes + '분 신장성 손목 신전·전완 스트레칭·그립 두께 점검.';
    var label = light ? '가드 · 가벼운 신장성·스트레칭 · 약 ' + ELBOW_LATERAL_LOAD.lightMinutes + '분'
      : detail ? '상세 안내 · 약 ' + ELBOW_LATERAL_LOAD.detailMinutes + '분' : ELBOW_LATERAL_LOAD.label;
    var guardLine = light
      ? '오늘은 컨디션 ' + cond + '이라 강한 스매시·백핸드 강타·풀파워 드라이브·무거운 신장성 무게를 빼고 가벼운 신장성 손목 신전·전완 스트레칭으로 강도를 ' +
        ELBOW_LATERAL_LOAD.guardSpeedPct + '%로 낮춥니다. 통증이 ' +
        ELBOW_LATERAL_LOAD.painSafeMax + '/10을 넘으면 그 자리에서 멈추세요.'
      : '';

    return {
      on: true,
      level: level,
      title: ELBOW_LATERAL_LOAD.title,
      label: label,
      minutes: minutes,
      tier: tier,
      tierLabel: t.label,
      guarded: guarded,
      perWeekLabel: ELBOW_LATERAL_LOAD.perWeekLabel,
      why: why,
      steps: steps,
      cue: cue,
      reason: reason,
      advice: advice,
      brief: brief,
      short: brief,
      line: line,
      guardLine: guardLine,
      rehabLine: light ? '팔꿈치 외측 — 오늘은 강도 낮춰 가벼운 신장성 손목 신전·전완 스트레칭만.'
        : detail ? '테니스 엘보 상세 — ' + steps[0].name + '부터 · 전완 스트레칭·그립 두께·밴드.'
          : '테니스 엘보 예방 — 6주 코스 · 매일 약 ' + ELBOW_LATERAL_LOAD.minutes + '분 신장성 손목 신전·전완 스트레칭·그립 두께 점검.',
      note: '논문들은 주로 테니스 엘보가 있는 성인을 대상으로 한 연구라 배드민턴 동호인에게 그대로 적용되지는 않아요. ' +
        '6주 동안 매일, 통증 3/10 이하에서 천천히 내리기로 진행하고, 통증이 ' + ELBOW_LATERAL_LOAD.painSafeMax +
        '/10을 넘거나 물건 들기·악력에서 아프면 훈련을 멈추고 진료를 먼저 받으세요.',
      source: ELBOW_LATERAL_LOAD.source,
      sourceShort: ELBOW_LATERAL_LOAD.sourceShort,
      stats: ELBOW_LATERAL_LOAD_STATS
    };
  }

  /* ---------- 네트 헤어핀 · 리프트 전환 & 전위 압박 — 급수 3단계 × 단식/복식 (bm-v1.219.0) ----------
   * [WIL26] Williams (2026), Cambridge Sport Science (DOI: 10.62852/css/2026/223) — 2013 주요 국제대회
   *   남자 단식 36경기 구역별 타구 분석: 전위(n = 8,205)는 리프트 33.5% · 타이트 드롭 20.0% ·
   *   브러시 드롭 16.1% · 푸시 14.7% · 헤어핀/크로스 6.7% · 네트 킬 4.6%, 미드코트(n = 3,137)는
   *   블록 59.3% · 드라이브 17.2% · 리프트 9.7%. 전위 샷을 능동(타이트 드롭·브러시 드롭·네트 킬·블록) /
   *   수동(리프트) / 전환(푸시·크로스 헤어핀) 3분류로 정리.
   * [YUA24] Yuan, Wang, Yang & Yu (2024), PLOS ONE 19(11):e0312801
   *   (DOI: 10.1371/journal.pone.0312801, PMID 39541378, PMC11563442) — 세계 정상급 단식 10경기 영상 분석:
   *   랠리 마지막 3타에서 리프트(마지막 22%·직전타 26%) · 드롭 15% · 네트 블록 10~14% ·
   *   네트 샷 7~11% 비중이 높음 → 한 방보다 상대를 밀어내 다음 공격을 만드는 전환.
   * [SHE25] Sheng et al. (2025), Scientific Reports 15:10575
   *   (DOI: 10.1038/s41598-025-87610-7, PMID 40148361, PMC11950166) — 2019~2023 국제대회 톱10 남녀 단식
   *   303경기(남 153·여 150) 머신러닝 분석: 네트 앞 플레이(Net Front) 빈도가 높을수록 이길 가능성 ↑.
   * 분기: 급수 3단계(low 초심~D조 / mid C~B조 / high A조~자강·선수부) × 단식/복식.
   * 가드: 컨디션 4 이하 또는 무릎·발목·아킬레스건 통증 → 깊고 무리한 전위 런지 대신 제자리·얕은 리프트 중심(강도 60%).
   * 노출: 약점·메모·훈련계획에 네트·헤어핀·리프트·전위·드롭·푸시·크로스가 있으면 weak/note/plan,
   *   없어도 base 단계 기본 접힘 카드로 열람 가능.
   * 같은 입력이면 항상 같은 결과(순수 함수). */
  var NET_PLAY_TRANSITION = {
    title: '네트 헤어핀 · 리프트 전환 & 전위 압박',
    minutes: { singles: 9, doubles: 8 },
    guardMinutes: { singles: 6, doubles: 5 },
    weakWords: ['네트 헤어핀', '헤어핀', '리프트', '전위', '크로스 헤어핀', '브러시 드롭', '타이트 드롭', '네트 킬', '네트 블록', '숏서비스', '숏 서비스', '네트 플레이', '네트 압박'],
    noteWords: ['네트 헤어핀', '헤어핀', '리프트', '전위', '크로스 헤어핀', '브러시 드롭', '타이트 드롭', '네트 킬', '네트 블록', '숏서비스', '숏 서비스', '네트 플레이', '네트 압박', '네트', '드롭'],
    planWords: ['네트 헤어핀', '헤어핀', '리프트', '전위', '크로스 헤어핀', '브러시 드롭', '타이트 드롭', '네트 킬', '네트 블록', '숏서비스', '숏 서비스', '네트 플레이', '네트 압박', '네트'],
    doublesWords: ['복식', '혼복', '혼합', 'doubles'],
    singlesWords: ['단식', 'singles'],
    painAreas: ['무릎', '발목', '아킬레스건'],
    condGuardMax: 4,
    guardSpeedPct: 60,
    tiers: {
      low: {
        label: '초심~D조',
        doubles: {
          sets: '8개 × 2세트',
          line: '초심~D조 복식은 네트 앞 헤어핀과 얕은 리프트를 번갈아 상대를 앞뒤로 움직이게 하는 것부터 — 8개 × 2세트.',
          advice: '헤어핀 → 얕은 리프트 전환 8개 × 2세트 → 푸시·크로스 헤어핀 연결 8구 × 2세트.',
          drills: [
            { name: '네트 앞 헤어핀 — 능동으로 먼저 누르기', sets: '8개 × 2세트',
              how: '파트너의 낮은 공을 네트 위 10cm 안으로 떨어뜨리는 헤어핀. 라켓을 뒤로 빼지 말고 발을 앞으로 내디뎌 높은 타점에서 손목 힘만 뺍니다.' },
            { name: '헤어핀 → 얕은 리프트 전환', sets: '8구 × 2세트',
              how: '헤어핀을 보낸 뒤 상대가 네트 앞으로 받아오면 얕은 리프트로 뒤쪽으로 밀어내고, 상대가 띄우면 바로 후위 공격을 준비합니다. 억지로 한 방에 끝내지 마세요.' }
          ]
        },
        singles: {
          sets: '8개 × 2세트',
          line: '초심~D조 단식은 헤어핀·짧은 드롭으로 상대를 앞으로 끌어낸 뒤 얕은 리프트로 밀어내는 전환부터 — 8개 × 2세트.',
          advice: '헤어핀·짧은 드롭 8개 × 2세트 → 얕은 리프트로 밀어내기 8구 × 2세트.',
          drills: [
            { name: '헤어핀·짧은 드롭 — 능동으로 먼저 누르기', sets: '8개 × 2세트',
              how: '파트너의 낮은 공을 네트 앞에서 받아 네트 위 10cm 안으로 떨어뜨립니다. 상대를 앞으로 끌어내는 게 목표이고, 로브로 띄우지 않습니다.' },
            { name: '얕은 리프트 → 상대 뒤로 밀기', sets: '8구 × 2세트',
              how: '헤어핀·드롭 뒤 상대가 앞으로 나오면 얕은 리프트로 뒤쪽으로 밀어냅니다. 깊게만 올리지 말고 상대가 뒤로 물러나게 하는 높이를 찾으세요.' }
          ]
        }
      },
      mid: {
        label: 'C~B조',
        doubles: {
          sets: '10개 × 3세트',
          line: 'C~B조 복식은 전위 3분류(능동·수동·전환)를 구분해 쓰고, 푸시·크로스 헤어핀으로 상대 리프트를 유도해 4구 후위 공격으로 연결 — 10개 × 3세트.',
          advice: '타이트 드롭·푸시 전환 10개 × 3세트 → 리프트 후 네트 블록 연결 10구 × 3세트.',
          drills: [
            { name: '타이트 드롭·브러시 드롭·푸시 순환', sets: '10개 × 3세트',
              how: '전위에서 타이트 드롭 20.0%·브러시 드롭 16.1%·푸시 14.7% 비중을 참고해 세 갈래를 번갈아 칩니다. 공이 높게 오면 네트 킬, 낮게 오면 리프트로 전환하세요.' },
            { name: '푸시·크로스 헤어핀 → 상대 리프트 → 4구 연결', sets: '10구 × 3세트',
              how: '전환(푸시·크로스 헤어핀)으로 상대를 흔든 뒤 상대가 띄우면 후위 파트너가 4구로 공격하고 앞 사람은 네트 블록으로 막습니다.' }
          ]
        },
        singles: {
          sets: '10개 × 3세트',
          line: 'C~B조 단식은 헤어핀·타이트 드롭으로 상대를 끌어내고, 상대가 띄우면 깊은 리프트로 밀어낸 뒤 미드코트 블록(59.3%)·드라이브(17.2%)로 전환 — 10개 × 3세트.',
          advice: '전위 능동·수동·전환 순환 10개 × 3세트 → 미드코트 블록·드라이브 10구 × 3세트.',
          drills: [
            { name: '전위 3분류 순환 — 능동·수동·전환', sets: '10개 × 3세트',
              how: '능동(타이트 드롭·브러시 드롭·네트 킬·블록) · 수동(리프트) · 전환(푸시·크로스 헤어핀)을 표식으로 정해 두고 10개씩 번갈아 칩니다. 전위에서 가장 많은 샷은 리프트 33.5%입니다.' },
            { name: '리프트 → 미드코트 블록·드라이브 전환', sets: '10구 × 3세트',
              how: '상대가 띄운 공을 리프트로 깊게 밀어낸 뒤 상대 스매시를 미드코트에서 블록·드라이브로 받아냅니다. 미드코트는 블록 59.3%·드라이브 17.2%가 주력입니다.' }
          ]
        }
      },
      high: {
        label: 'A조~자강·선수부',
        doubles: {
          sets: '12구 × 3세트',
          line: 'A조~자강·선수부 복식은 네트 앞에서 리프트 33.5%·타이트 드롭 20.0%·푸시 14.7%를 상황에 맞게 고르고, 마지막 3타 리프트 22%·드롭 15%·네트 블록 10~14% 흐름처럼 상대를 밀어내 다음 공격을 만드는 전환 — 12구 × 3세트.',
          advice: '전위 3분류 전환 압박 12구 × 3세트 → 마지막 3타 전환 연결 12구 × 3세트.',
          drills: [
            { name: '전위 3분류 전환 압박 — 리프트·타이트 드롭·푸시', sets: '12구 × 3세트',
              how: '전위에서 상대 위치를 보고 능동(타이트 드롭·네트 킬)·수동(리프트)·전환(푸시·크로스 헤어핀)을 고릅니다. 리프트 33.5%·타이트 드롭 20.0%·푸시 14.7%를 기준으로 무리한 샷을 줄이세요.' },
            { name: '마지막 3타 — 리프트→드롭→네트 블록 연결', sets: '12구 × 3세트',
              how: '랠리 끝에서 리프트(마지막 22%·직전타 26%)로 상대를 뒤로 밀어낸 뒤 드롭 15%·네트 블록 10~14%로 이어지는 전환을 연습합니다. 한 방에 끝내기보다 다음 공격 기회를 만드는 게 핵심입니다.' }
          ]
        },
        singles: {
          sets: '12구 × 3세트',
          line: 'A조~자강·선수부 단식은 헤어핀/크로스(6.7%)·타이트 드롭(20.0%)·브러시 드롭(16.1%)로 상대를 앞으로 끌어내고, 리프트 33.5%로 깊게 밀어낸 뒤 미드코트 블록(59.3%)·드라이브(17.2%)로 전환 — 마지막 3타 리프트 22%·직전타 26%처럼 전환의 연속이 핵심 — 12구 × 3세트.',
          advice: '헤어핀/크로스·드롭·리프트 선택 12개 × 3세트 → 마지막 3타 전환 랠리 12구 × 3세트.',
          drills: [
            { name: '헤어핀/크로스·타이트 드롭·브러시 드롭 선택', sets: '12개 × 3세트',
              how: '상대가 네트 앞에 있으면 리프트, 뒤에 있으면 타이트 드롭·브러시 드롭, 옆으로 흔들 때는 크로스 헤어핀(6.7%)을 고릅니다. 네트 앞 플레이 빈도가 높을수록 승리와 연결됩니다.' },
            { name: '마지막 3타 전환 랠리 — 리프트 22%·드롭 15%·블록 10~14%', sets: '12구 × 3세트',
              how: '랠리 끝에서 리프트·드롭·네트 블록·네트 샷(7~11%)을 이어 붙여 상대를 밀어내고 다음 공격 기회를 만듭니다. 마지막 공을 무리하게 노리지 말고 상대가 띄우게 만드세요.' }
          ]
        }
      }
    },
    guardDrills: {
      doubles: {
        name: '제자리 얕은 리프트만 (강도 60% · 깊은 전위 런지 없음)',
        sets: { low: '6개 × 1세트', mid: '8개 × 1세트', high: '10개 × 1세트' },
        how: '컨디션이 낮거나 무릎·발목·아킬레스가 아픈 날은 깊고 무리한 전위 런지와 강한 네트 킬을 빼고, 제자리에서 얕은 리프트와 가벼운 헤어핀만 강도 60%로 합니다. 통증이 3/10을 넘으면 그 자리에서 멈추세요.'
      },
      singles: {
        name: '제자리 얕은 리프트만 (강도 60% · 깊은 전위 런지 없음)',
        sets: { low: '6개 × 1세트', mid: '8개 × 1세트', high: '10개 × 1세트' },
        how: '컨디션이 낮거나 무릎·발목·아킬레스가 아픈 날은 깊고 무리한 전위 런지와 강한 네트 킬을 빼고, 제자리에서 얕은 리프트와 가벼운 헤어핀만 강도 60%로 합니다. 통증이 3/10을 넘으면 그 자리에서 멈추세요.'
      }
    }
  };
  var NET_PLAY_TRANSITION_STATS = {
    minutesSingles: NET_PLAY_TRANSITION.minutes.singles,
    minutesDoubles: NET_PLAY_TRANSITION.minutes.doubles,
    guardMinutesSingles: NET_PLAY_TRANSITION.guardMinutes.singles,
    guardMinutesDoubles: NET_PLAY_TRANSITION.guardMinutes.doubles,
    condGuardMax: NET_PLAY_TRANSITION.condGuardMax,
    guardSpeedPct: NET_PLAY_TRANSITION.guardSpeedPct,
    matches: 36, forecourtShots: 8205, midcourtShots: 3137,
    liftPct: 33.5, tightDropPct: 20.0, brushDropPct: 16.1, pushPct: 14.7, hairpinCrossPct: 6.7, netKillPct: 4.6,
    midBlockPct: 59.3, midDrivePct: 17.2, midLiftPct: 9.7,
    lastLiftPct: 22, penultLiftPct: 26, lastDropPct: 15,
    netBlockMinPct: 10, netBlockMaxPct: 14, netShotMinPct: 7, netShotMaxPct: 11,
    mlMatches: 303, mlMenMatches: 153, mlWomenMatches: 150,
    tiers: 3, disciplines: 2, doiCount: 3, pmidCount: 2, pmcCount: 2
  };
  NET_PLAY_TRANSITION.source = 'Williams, Cambridge Sport Science 2026 (DOI: 10.62852/css/2026/223) · ' +
    'Yuan, Wang, Yang & Yu, PLOS ONE 2024 (DOI: 10.1371/journal.pone.0312801, PMID 39541378, PMC11563442) · ' +
    'Sheng et al., Scientific Reports 2025 (DOI: 10.1038/s41598-025-87610-7, PMID 40148361, PMC11950166)';
  NET_PLAY_TRANSITION.sourceShort = '참고 논문 · Williams 2026 CSS (남자 단식 36경기 전위 8,205·미드코트 3,137: 리프트 33.5%·타이트 드롭 20.0%·브러시 드롭 16.1%·푸시 14.7%·헤어핀/크로스 6.7%·네트 킬 4.6% · 미드코트 블록 59.3%·드라이브 17.2%·리프트 9.7%) · ' +
    'Yuan 2024 PLOS ONE (단식 10경기 마지막 3타: 리프트 22%·직전타 26%·드롭 15%·네트 블록 10~14%) · ' +
    'Sheng 2025 Sci Rep (국제대회 303경기: 네트 앞 플레이가 승리와 연결)';

  /* 급수 → 네트 플레이·전위 전환 단계 (low 초심~D조 / mid C~B조 / high A조~자강·선수부) */
  function netPlayTransitionTierOf(level) {
    var tier = GRADE_TIER[gradeOf(level)];
    if (tier == null || tier < 0) return 'mid';
    if (tier <= 1) return 'low';
    if (tier <= 3) return 'mid';
    return 'high';
  }

  /* 종목 문자열 → 'doubles' | 'singles' */
  function netPlayTransitionModeOf(discipline) {
    var s = String(discipline || '').toLowerCase();
    if (s.indexOf('단식') >= 0 || s.indexOf('single') >= 0) return 'singles';
    for (var i = 0; i < NET_PLAY_TRANSITION.doublesWords.length; i++) {
      if (s.indexOf(String(NET_PLAY_TRANSITION.doublesWords[i]).toLowerCase()) >= 0) return 'doubles';
    }
    return 'singles';
  }

  /* netPlayTransitionGuide(entry, profile)
   *   entry: { weakness, note, plan, done, cond, intensity, pain, todayPains }
   *   profile: { level, discipline } (급수 문자열 하나만 넘겨도 됨)
   *   → { on, level:'weak'|'note'|'plan'|'base', title, label, minutes, tier, tierLabel, mode,
   *       disciplineLabel, guarded, why[], cue[], drills[], reason, advice, brief, short, line, guardLine,
   *       rehabLine, note, source, sourceShort, stats }
   * 약점·메모·훈련계획에 네트·헤어핀·리프트·전위·드롭·푸시·크로스 키워드가 있으면 weak/note/plan,
   * 없어도 base 단계 기본 접힘 카드로 열람합니다.
   * 컨디션 4 이하 또는 무릎·발목·아킬레스건 통증이면 깊고 무리한 전위 런지·강한 네트 킬을 빼고
   * 제자리·얕은 리프트 중심(강도 60%)으로 제한합니다(guarded). */
  function netPlayTransitionGuide(entry, profile) {
    entry = entry || {};
    var prof = guideProfileOf(profile);
    var tier = netPlayTransitionTierOf(prof.level);
    var t = NET_PLAY_TRANSITION.tiers[tier];
    var weak = (entry.weakness || entry.weakSkills || []).filter(Boolean).map(String);
    var noteText = String(entry.note != null ? entry.note : (entry.text || ''));
    var planText = String(entry.plan != null ? entry.plan
      : (entry.trainingPlan != null ? entry.trainingPlan : (entry.trainPlan || '')));
    var cond = entry.cond == null || entry.cond === '' ? null : Number(entry.cond);
    var discipline = String(prof.discipline || entry.discipline || '');
    var mode = netPlayTransitionModeOf(discipline);
    var disciplineLabel = mode === 'doubles' ? '복식' : '단식';
    var minutes = NET_PLAY_TRANSITION.minutes[mode];
    var pains = U.uniq((entry.pain || []).concat(entry.todayPains || []).filter(Boolean));
    var todayPains = (entry.todayPains || entry.pain || []).filter(Boolean);

    function wordIn(text, list) {
      for (var x = 0; x < list.length; x++) if (String(text).indexOf(list[x]) >= 0) return list[x];
      return '';
    }
    var weakHit = '';
    for (var i = 0; i < weak.length && !weakHit; i++) {
      var ww = wordIn(weak[i], NET_PLAY_TRANSITION.weakWords);
      if (ww) weakHit = weak[i];
    }
    var word = wordIn(noteText, NET_PLAY_TRANSITION.noteWords);
    var planWord = wordIn(planText, NET_PLAY_TRANSITION.planWords);
    var level = weakHit ? 'weak' : (word ? 'note' : (planWord ? 'plan' : 'base'));

    var todayPain = '';
    NET_PLAY_TRANSITION.painAreas.forEach(function (p) { if (!todayPain && todayPains.indexOf(p) >= 0) todayPain = p; });
    var pastPain = '';
    NET_PLAY_TRANSITION.painAreas.forEach(function (p) { if (!pastPain && pains.indexOf(p) >= 0) pastPain = p; });
    var notePain = '';
    if (noteText) {
      for (var pa = 0; pa < NET_PLAY_TRANSITION.painAreas.length && !notePain; pa++) {
        var area = NET_PLAY_TRANSITION.painAreas[pa];
        var areaAt = noteText.indexOf(area);
        if (areaAt >= 0) {
          var around = noteText.slice(areaAt, areaAt + area.length + 6);
          if (/통증|아프|아파|아픈|뻐근|당김|당겨|쑤시/.test(around)) notePain = area;
        }
      }
    }
    var painHit = todayPain || notePain || pastPain;
    var lowCond = cond != null && cond <= NET_PLAY_TRANSITION.condGuardMax;
    var guarded = !!painHit || lowCond;

    var why = [];
    if (weakHit) why.push('약점 ' + weakHit);
    if (word) why.push('메모 ‘' + word + '’');
    if (planWord) why.push('훈련계획 ‘' + planWord + '’');
    if (painHit) why.push(painHit + ' 통증');
    if (lowCond) why.push('컨디션 ' + cond);

    var line = '2013년 주요 국제대회 남자 단식 36경기(전위 8,205타·미드코트 3,137타)를 분석하면 전위는 리프트 33.5%, 타이트 드롭 20.0%, 브러시 드롭 16.1%, 푸시 14.7%, 헤어핀/크로스 6.7%, 네트 킬 4.6%였고 미드코트는 블록 59.3%, 드라이브 17.2%, 리프트 9.7%였습니다. ' +
      '세계 정상급 단식 10경기 영상 분석에서는 랠리 마지막 3타에서 리프트(마지막 22%·직전타 26%)와 드롭 15%, 네트 블록 10~14%, 네트 샷 7~11%의 비중이 높아, 무리한 한 방보다 상대를 밀어내고 다음 공격 기회를 만드는 전환이 핵심이었습니다. ' +
      '2019~2023 국제대회 톱10 남녀 단식 303경기를 머신러닝으로 분석한 연구에서도 네트 앞 플레이 빈도가 높을수록 승리와 연결되었습니다.';
    var cue = [
      '① 전위 샷을 세 갈래로 나눠 쓰세요 — 능동(타이트 드롭·브러시 드롭·네트 킬·블록) · 수동(리프트) · 전환(푸시·크로스 헤어핀).',
      '② 전위에서 가장 많은 건 리프트 33.5% — 무리해서 능동 샷만 고집하지 말고 깊게 밀어내 자리를 잡은 뒤, 타이트 드롭 20.0%·브러시 드롭 16.1%·푸시 14.7%로 상대를 흔드세요.',
      '③ 미드코트는 블록 59.3%·드라이브 17.2% — 네트 앞에서 상대 리프트를 받아내고 미드코트 블록·드라이브로 다시 전환하세요.',
      '④ 마지막 3타는 리프트 22%(직전타 26%)·드롭 15%·네트 블록 10~14%·네트 샷 7~11% — 한 방보다 상대를 밀어내 다음 공격 기회를 만드는 전환이 핵심입니다.',
      tier === 'low' ? '⑤ 초심~D조는 헤어핀·짧은 드롭과 얕은 리프트를 번갈아 — 네트 위 10cm 감각부터 익히세요.'
        : tier === 'mid' ? '⑤ C~B조는 전위 3분류를 구분해 쓰고, 푸시·크로스 헤어핀 전환 뒤 4구 공격으로 연결하세요.'
          : '⑤ A조~자강·선수부는 상대 위치를 보고 능동·수동·전환을 고르며, 마지막 3타 흐름을 전환의 연속으로 가져가세요.',
      mode === 'doubles' ? '⑥ 복식은 앞 사람이 네트에서 눌러 상대를 띄우게 하고, 후위 파트너의 4구 공격과 네트 블록으로 이어 가세요.'
        : '⑥ 단식은 헤어핀·드롭으로 상대를 앞으로 끌어낸 뒤 리프트로 뒤로 밀어내고, 미드코트 블록·드라이브로 전환하세요.'
    ];
    if (guarded) {
      cue.push('오늘은 ' + (painHit ? painHit + ' 통증' : '컨디션 ' + cond) + '이 있어 깊고 무리한 전위 런지·강한 네트 킬은 빼고 제자리·얕은 리프트 중심으로 강도를 ' +
        NET_PLAY_TRANSITION.guardSpeedPct + '%로 낮춥니다.' + (painHit ? ' ' + PAIN_RULE.stop : '') + ' 통증이 3/10을 넘으면 멈추세요.');
    }

    var d = t[mode];
    var drills, advice, label, guardLine, rehabLine, brief;
    if (guarded) {
      var gd = NET_PLAY_TRANSITION.guardDrills[mode];
      drills = [{ name: gd.name, sets: gd.sets[tier] || gd.sets.mid, how: gd.how }];
      minutes = NET_PLAY_TRANSITION.guardMinutes[mode];
      advice = '오늘은 ' + drills[0].name + ' ' + drills[0].sets + ' — 제자리·얕은 리프트 중심, 통증 3/10 넘으면 멈추기.';
      label = '가드 · 제자리 얕은 리프트 · 약 ' + minutes + '분';
      guardLine = '오늘은 ' + (painHit ? painHit + ' 통증' : '컨디션 ' + cond) + '이 있어 깊고 무리한 전위 런지·강한 네트 킬은 빼고 제자리·얕은 리프트 중심으로 강도를 ' +
        NET_PLAY_TRANSITION.guardSpeedPct + '%로 낮춥니다.' + (painHit ? ' ' + PAIN_RULE.stop : '');
      rehabLine = '네트 플레이 — 오늘은 강도 ' + NET_PLAY_TRANSITION.guardSpeedPct + '% 제자리 얕은 리프트 ' + drills[0].sets + '만.';
      brief = '네트 플레이 — 강도 ' + NET_PLAY_TRANSITION.guardSpeedPct + '% · 제자리 얕은 리프트 · ' + t.label + ' · ' + drills[0].sets + '.';
    } else {
      drills = d.drills.map(function (x) { return { name: x.name, sets: x.sets, how: x.how }; });
      advice = d.advice;
      label = (mode === 'doubles' ? '전위 3분류 · 리프트·드롭 전환' : '헤어핀·드롭·리프트 전환') + ' · 약 ' + minutes + '분';
      guardLine = '';
      rehabLine = '네트 플레이 — ' + drills[0].name + ' ' + drills[0].sets + ' → ' + (mode === 'doubles' ? '4구 후위 공격·네트 블록 연결.' : '미드코트 블록·드라이브 전환.');
      brief = '네트 플레이 — ' + (mode === 'doubles' ? '전위 3분류·리프트·드롭 전환' : '헤어핀·드롭·리프트 전환') +
        ' · ' + t.label + ' · ' + drills[0].sets + '.';
    }

    var trigger = level === 'weak' ? '오늘 약점으로 ‘' + weakHit + '’를 골랐어요.'
      : level === 'note' ? '오늘 메모에 ‘' + word + '’라고 적었어요.'
        : level === 'plan' ? '오늘 훈련계획에 ‘' + planWord + '’가 들어 있어요.'
          : '오늘은 네트 플레이 메모가 없어 기본 네트 플레이 가이드로 보여요.';
    var reason = trigger + ' ' + line;

    return {
      on: true,
      level: level,
      title: NET_PLAY_TRANSITION.title,
      label: label,
      minutes: minutes,
      tier: tier,
      tierLabel: t.label,
      mode: mode,
      disciplineLabel: disciplineLabel,
      guarded: guarded,
      why: why,
      cue: cue,
      drills: drills,
      reason: reason,
      advice: advice,
      brief: brief,
      short: brief,
      line: guarded
        ? '오늘은 제자리·얕은 리프트 중심으로 강도를 줄입니다 — 깊고 무리한 전위 런지와 강한 네트 킬은 쉬고, 네트 앞에서 안정된 자세를 유지하세요.'
        : d.line,
      guardLine: guardLine,
      rehabLine: rehabLine,
      note: '논문들은 국제대회 상위권 경기 분석이라 동호인 경기에서는 수치가 조금 다를 수 있어요. ' +
        '전위에서 무리한 한 방보다 리프트·드롭·헤어핀 전환으로 상대를 밀어내되, 무릎·발목·아킬레스가 아프면 강도를 낮추고 통증이 3/10을 넘으면 멈추세요.',
      source: NET_PLAY_TRANSITION.source,
      sourceShort: NET_PLAY_TRANSITION.sourceShort,
      stats: NET_PLAY_TRANSITION_STATS
    };
  }
  /* ---------- 손목·TFCC·척측 통증 보호 & 전완·손목 안정화 — 예방·상세·통증·급성 4분기 + 급수 3단계 (bm-v1.225.0) ----------
   * [ABD19] Abdelmegeed, Lohman, Daher, Kume & Syed (2019), Journal of Sport Rehabilitation
   *   (DOI: 10.1123/jsr.2018-0095, PMID: 30676202) — 척측 손목 통증 무작위 대조시험: 척측 지지 보조기 단독 및
   *   보조기 + 강화운동 모두 통증·기능·악력을 유의하게 개선.
   * [TEH26] Teh, Pang, Tai, Tan & Lee (2026), Journal of Hand Surgery (Asian-Pacific Volume)
   *   (DOI: 10.1142/s2424835526500451) — TFCC 의심 척측 손목 통증의 단계별 보존 재활
   *   (4주 고정 → 3~4주 DRUJ 동적 안정근 강화 → 4주 신경근 재훈련): NPRS 평균 4점 감소 · 1년 내 수술 0건.
   * [SEN19] Senadheera, Mayooran & Dissanayake (2019), American Journal of Sports Science and Medicine
   *   (DOI: 10.12691/ajssm-7-1-3) — 배드민턴 상지 건병증 28%(손목 4%·손 4%),
   *   상지 유연성 루틴 미실시 선수에서 유의하게 높음(p < 0.05).
   * 분기: prevent(일반 — 척측 지지·부하 제한 → DRUJ 동적 안정근 강화 → 상지 유연성 루틴(웜업/쿨다운) → 단계별 복귀 기준) /
   *   detail(손목·손·TFCC·척측·손바닥·손등 키워드 상세 루틴) /
   *   pain(오늘 손목 통증 또는 메모 통증 — 강한 스매시·백핸드 강타·손목 비틀기·무거운 그립 제외, 척측 지지·가벼운 안정근) /
   *   acute(욱신거림·붓기·비틀기/쥐기 불가 → 오늘 훈련 중단·척측 보조기 고정 준비·정형외과 진료).
   * 가드: 컨디션 4 이하 또는 통증 보호 시 강한 스윙·무거운 그립을 빼고 가벼운 안정근·유연성(강도 60%)으로 전환.
   * 노출: prevent 기본 접힘 카드는 진단 줄을 늘리지 않고 카드로만, detail 이상은 진단 줄.
   * 같은 입력이면 항상 같은 결과(순수 함수). */
  var WRIST_TFCC_LOAD = {
    title: '손목·TFCC 보호 · 척측 지지 & 전완 안정화',
    label: '4주 지지 → 3~4주 안정화 → 4주 재훈련',
    minutes: 10,
    detailMinutes: 12,
    painMinutes: 8,
    lightMinutes: 8,
    painSafeMax: 3,
    condGuardMax: 4,
    guardSpeedPct: 60,
    braceWeeks: 4,
    drujWeeksMin: 3,
    drujWeeksMax: 4,
    neuromuscWeeks: 4,
    perWeekLabel: '4주 지지 → 3~4주 안정화 → 4주 재훈련',
    words: ['손목', '손', 'TFCC', 'tfcc', '척측', '손바닥', '손등', '손가락', '새끼손가락', '새끼 손가락', 'DRUJ', 'druj', '손목 비틀', '손목비틀'],
    painWords: ['통증', '아파', '아프', '아픈', '뻐근', '찌릿', '쑤시', '당김', '당겨', '시큰', '불편'],
    acuteWords: ['욱신', '붓', '부어', '부었', '걸림', '걸려', '돌릴 수 없', '돌리기 힘', '비틀기 힘', '비틀 때', '손을 못', '손을 쓸 수 없', '쥐기 힘', '쥐지를 못', '문 열', '문고리', '물건 들', '주전자', '병뚜껑', '주먹을 못', '악력이 아'],
    painAreas: ['손목', '손', '손가락'],
    tiers: {
      low: {
        label: '초심~D조',
        brace: '척측 지지 보조기 4주 — 라켓 잡을 때만 착용',
        detailBrace: '척측 지지 보조기·테이프 4주 — 라켓 잡을 때만 착용',
        braceHow: '손목 새끼손가락 쪽(척측)을 받쳐 주는 보조기나 테이프를 4주 동안 라켓 잡을 때만 착용합니다. 하루 종일 조이지 말고, 강한 스매시·백핸드 강타·손목 비틀기와 무거운 그립은 통증 3/10 이하로 내려올 때까지 쉽니다.',
        strength: 'DRUJ 동적 안정근 — 손목 중립 버티기 5초 × 8회 × 2세트',
        detailStrength: 'DRUJ 동적 안정근 — 손목 중립 버티기 5초 × 10회 × 2세트 + 손목 신전 3초 내리기 10회',
        strengthHow: '팔꿈치를 몸 옆에 붙이고 손목을 중립으로 세운 채, 손등을 새끼손가락 쪽으로 기울이려는 힘에 맞서 5초 버팁니다. 맨손이나 0.5L 물병으로 가볍게 하고, 통증 3/10을 넘지 않는 범위에서만 하세요. 이 근육이 DRUJ(아래팔 두 뼈의 회전 관절)를 동적으로 잡아 줍니다.',
        flex: '상지 유연성 — 손목 굴곡·신전 스트레칭 20초 × 좌우 2회',
        flexHow: '웜업과 쿨다운에 손목 굴곡·신전 스트레칭을 넣습니다. 팔을 앞으로 뻗어 손바닥을 아래로 돌린 뒤 반대 손으로 손끝을 부드럽게 당겨 전완 바깥을 20초, 손바닥을 위로 돌려 안쪽을 20초 늘립니다. 좌우 2회씩, 통증 3/10 이하로만 하세요.',
        ret: '복귀 기준 — 통증 3/10 이하 1주 유지 → 가벼운 리프트·헤어핀부터',
        retHow: '4주 지지(보조기) → 3~4주 DRUJ 동적 안정근 강화 → 4주 협응 재훈련 순서로 올리고, 각 단계에서 통증 3/10 이하가 유지될 때만 다음 단계로 넘어갑니다. 초심~D조는 가벼운 리프트·헤어핀부터 라켓을 잡고 스매시·백핸드 강타는 마지막에 넣으세요.',
        cue: '초심~D조는 맨손·0.5L 물병으로 손목 중립 버티기 5초 × 8회 × 2세트부터 — 보조기는 라켓 잡을 때만.'
      },
      mid: {
        label: 'C~B조',
        brace: '척측 지지 보조기 4주 + 플레이 중 테이핑',
        detailBrace: '척측 지지 보조기 4주 + 플레이 중 테이핑 — 라켓 잡을 때만',
        braceHow: '손목 척측을 받쳐 주는 보조기를 4주 동안 라켓 잡을 때만 착용하고, 경기·연습 중에는 테이핑으로 보강합니다. 강한 스매시·백핸드 강타·리버스 슬라이스 같은 손목 비틀기와 무거운 그립은 통증 3/10 이하로 내려올 때까지 줄이세요.',
        strength: 'DRUJ 동적 안정근 — 0.5kg 손목 버티기·회전 저항 5초 × 10회 × 3세트',
        detailStrength: 'DRUJ 동적 안정근 — 0.5~1kg 손목 버티기·회전 저항 5초 × 12회 × 3세트 + 손목 신전 3초 내리기 15회',
        strengthHow: '팔꿈치를 몸 옆에 붙이고 손목을 중립으로 세운 뒤 0.5~1kg 아령·물병을 잡고, 손등을 새끼손가락 쪽으로 기울이려는 힘에 맞서 5초 버팁니다. 밴드가 있으면 손목 회전 저항을 5초씩 더하세요. 손목 신전 3초 내리기는 책상 끝에 팔뚝을 올리고 반대 손으로 들어 올린 뒤 천천히 내립니다.',
        flex: '상지 유연성 — 손목 굴곡·신전 스트레칭 30초 × 좌우 2세트 + 전완 마사지',
        flexHow: '팔을 앞으로 뻗어 손바닥을 아래로 돌린 뒤 반대 손으로 손끝을 당겨 전완 바깥을 30초, 손바닥을 위로 돌려 안쪽을 30초 늘립니다. 좌우 2세트 뒤 전완 근육을 가볍게 풀어 주세요. 통증 3/10 이하로만.',
        ret: '복귀 기준 — 4주 지지 → 3~4주 안정근 → 4주 협응 재훈련 뒤 드라이브·드롭 복귀',
        retHow: '4주 지지(보조기) → 3~4주 DRUJ 동적 안정근 강화 → 4주 협응 재훈련 순서로 올리고, 각 단계에서 통증 3/10 이하가 유지될 때만 다음 단계로 넘어갑니다. 드라이브·드롭샷은 안정근 단계 뒤부터, 풀파워 스매시·백핸드 강타는 마지막에 넣으세요.',
        cue: 'C~B조는 0.5~1kg 손목 버티기·회전 저항 5초 × 12회 × 3세트 + 손목 신전 3초 내리기 15회로 올리세요.'
      },
      high: {
        label: 'A조~자강·선수부',
        brace: '척측 지지 보조기 4주 — 스매시·백핸드 강타는 통증 3/10 이하까지 금지',
        detailBrace: '척측 지지 보조기 4주 + 플레이 중 테이핑 — 스매시·백핸드 강타 금지',
        braceHow: '손목 척측 보조기를 4주 동안 라켓 잡을 때만 착용하고 경기 중에는 테이핑으로 보강합니다. 강한 스매시·백핸드 강타·리버스 슬라이스·손목 비틀기와 무거운 그립은 통증 3/10 이하로 내려올 때까지 하지 않습니다.',
        strength: 'DRUJ 동적 안정근 — 1kg 손목 버티기·회전 저항 5초 × 12회 × 3세트 + 손목 신근 편심 15회 × 3세트',
        detailStrength: 'DRUJ 동적 안정근 — 1~1.5kg 회전 저항 5초 × 12회 × 3세트 + 손목 신근 편심 15회 × 3세트 + 협응 재훈련',
        strengthHow: '팔꿈치를 몸 옆에 붙이고 손목을 중립으로 세운 뒤 1~1.5kg 아령·밴드로 회전 저항에 맞서 5초 버티기를 12회 × 3세트, 손목 신근 편심(3초 내리기) 15회 × 3세트를 더합니다. 마지막 4주는 협응 재훈련으로 라켓 스윙 궤적을 천천히 되찾으세요. 통증 3/10을 넘으면 무게를 빼세요.',
        flex: '상지 유연성 — 손목 굴곡·신전 스트레칭 30초 × 좌우 3세트 + 어깨·흉추 웜업',
        flexHow: '손목 굴곡·신전 스트레칭을 좌우 3세트씩 하고, 어깨 돌리기·흉추 회전 웜업을 함께 넣습니다. 웜업과 쿨다운 모두에서 상지 유연성 루틴을 빼지 마세요. 통증 3/10 이하로만.',
        ret: '복귀 기준 — 4주 지지 → 3~4주 안정근 → 4주 협응 재훈련 → 풀파워 스윙 복귀',
        retHow: '4주 지지(보조기) → 3~4주 DRUJ 동적 안정근 강화 → 4주 협응 재훈련을 모두 통증 3/10 이하에서 마친 뒤에 풀파워 스윙으로 돌아갑니다. 각 단계마다 다음 날 아침 통증이 3/10을 넘지 않는지 확인하세요.',
        cue: 'A조~자강·선수부는 1~1.5kg 회전 저항 5초 × 12회 × 3세트와 손목 신근 편심 15회 × 3세트, 4주 협응 재훈련까지 넣으세요.'
      }
    },
    lightSteps: [
      { name: '오늘은 강한 스매시·백핸드 강타·손목 비틀기·무거운 그립 빼기',
        how: '컨디션이 4 이하인 날은 풀파워 스매시, 백핸드 강타, 리버스 슬라이스 같은 손목 비틀기, 무거운 그립을 빼고 다음 훈련으로 미룹니다.' },
      { name: '척측 지지 보조기 — 라켓 잡을 때만 착용',
        how: '손목 새끼손가락 쪽(척측)을 받쳐 주는 보조기나 테이프를 라켓 잡을 때만 아프지 않게 착용하세요. 하루 종일 조이지 마세요.' },
      { name: '가벼운 DRUJ 안정근 — 손목 중립 버티기 5초 × 8회 × 2세트 (강도 60%)',
        how: '팔꿈치를 몸 옆에 붙이고 손목을 중립으로 세워 손등을 새끼손가락 쪽으로 기울이려는 힘에 맞서 5초 버티기만 8회 × 2세트. 강도 60%로 가볍게 하고 통증이 3/10을 넘으면 멈추세요.' },
      { name: '상지 유연성 — 손목 굴곡·신전 스트레칭 20초 × 좌우 2회',
        how: '팔을 앞으로 뻗어 손바닥을 아래로 돌린 뒤 반대 손으로 손끝을 부드럽게 당겨 전완 바깥을 20초, 손바닥을 위로 돌려 안쪽을 20초 늘립니다. 좌우 2회씩, 통증 3/10 이하로만.' }
    ],
    painSteps: [
      { name: '오늘은 강한 스매시·백핸드 강타·손목 비틀기·무거운 그립 제외',
        how: '손목 척측이 아프거나 뻐근한 날은 강한 스매시, 백핸드 강타, 리버스 슬라이스 같은 손목 비틀기, 무거운 그립을 빼세요. 통증이 있는 동작은 참지 말고 멈춥니다.' },
      { name: '척측 지지 보조기 — 라켓 잡을 때만 착용',
        how: '손목 새끼손가락 쪽(척측)을 받쳐 주는 보조기나 테이프를 라켓 잡을 때만 아프지 않게 착용하세요. 척측 지지 보조기는 통증·기능·악력 개선에 근거가 있습니다.' },
      { name: '가벼운 DRUJ 안정근 — 손목 중립 버티기 5초 × 8회 × 2세트',
        how: '팔꿈치를 몸 옆에 붙이고 손목을 중립으로 세워 손등을 새끼손가락 쪽으로 기울이려는 힘에 맞서 5초 버티기 8회 × 2세트. 통증이 3/10을 넘으면 그 자리에서 멈추세요.' },
      { name: '상지 유연성 스트레칭 · 통증 3/10 넘으면 중단',
        how: '손목 굴곡·신전 스트레칭을 20초 × 좌우 2회 부드럽게 합니다. 통증이 3/10을 넘거나 붓기·걸림이 있으면 훈련을 멈추고 진료를 먼저 받으세요.' }
    ],
    acuteSteps: [
      { name: '오늘 훈련 즉시 중단 — 스매시·백핸드·손목 비틀기 모두 쉬기',
        how: '손목 새끼손가락 쪽이 욱신거리거나 붓고, 비틀거나 쥐기 힘들면 오늘은 라켓을 잡지 않습니다. 아픈 손목으로 버티거나 억지로 돌리지 마세요.' },
      { name: '척측 지지 보조기로 고정 준비 — 4주 고정이 첫 단계',
        how: 'TFCC 의심 척측 통증의 보존 재활은 4주 고정에서 시작합니다. 손목 척측을 받치는 보조기나 테이프로 고정하고, 문을 열거나 주먹을 쥘 때도 아픈 손을 피하세요.' },
      { name: '가볍게 냉찜질 — 10분 안팎, 피부에 직접 대지 않기',
        how: '얼음주머니를 수건에 싸서 손목 척측에 10분 정도 올립니다. 뜨겁게 하거나 세게 주무르지 마세요.' },
      { name: '정형외과 진료 — 붓기·걸림·쥐기 불가가 이어지면 확인 받기',
        how: '붓기나 걸림, 손을 못 쓸 정도의 통증이 있거나 2주 넘게 이어지면 정형외과에서 TFCC·DRUJ를 확인받으세요. 통증이 3/10 이하로 내려오면 4주 지지·DRUJ 안정근 1단계부터 다시 시작합니다.' }
    ]
  };
  var WRIST_TFCC_LOAD_STATS = {
    minutes: WRIST_TFCC_LOAD.minutes,
    detailMinutes: WRIST_TFCC_LOAD.detailMinutes,
    painMinutes: WRIST_TFCC_LOAD.painMinutes,
    lightMinutes: WRIST_TFCC_LOAD.lightMinutes,
    painSafeMax: WRIST_TFCC_LOAD.painSafeMax,
    condGuardMax: WRIST_TFCC_LOAD.condGuardMax,
    guardSpeedPct: WRIST_TFCC_LOAD.guardSpeedPct,
    braceWeeks: WRIST_TFCC_LOAD.braceWeeks,
    drujWeeksMin: WRIST_TFCC_LOAD.drujWeeksMin,
    drujWeeksMax: WRIST_TFCC_LOAD.drujWeeksMax,
    neuromuscWeeks: WRIST_TFCC_LOAD.neuromuscWeeks,
    nprsDrop: 4, surgeryCases: 0, followUpMonths: 12,
    upperLimbTendinopathyPct: 28, wristPct: 4, handPct: 4, pThreshold: 0.05,
    steps: 4, detailSteps: 4, painSteps: 4, lightSteps: 4, acuteSteps: 4,
    tiers: 3, doiCount: 3, pmidCount: 1
  };
  WRIST_TFCC_LOAD.source = 'Abdelmegeed, Lohman, Daher, Kume & Syed, Journal of Sport Rehabilitation 2019 ' +
    '(DOI: 10.1123/jsr.2018-0095, PMID: 30676202) · ' +
    'Teh, Pang, Tai, Tan & Lee, Journal of Hand Surgery (Asian-Pacific Volume) 2026 ' +
    '(DOI: 10.1142/s2424835526500451) · ' +
    'Senadheera, Mayooran & Dissanayake, American Journal of Sports Science and Medicine 2019 ' +
    '(DOI: 10.12691/ajssm-7-1-3)';
  WRIST_TFCC_LOAD.sourceShort = '참고 논문 · Abdelmegeed 2019 J Sport Rehabil (척측 지지 보조기 단독·보조기+강화운동 모두 통증·기능·악력 개선) · ' +
    'Teh 2026 J Hand Surg Asian-Pac (4주 고정→3~4주 DRUJ 안정근→4주 협응 재훈련: 통증 평균 4점 감소·1년 내 수술 0건) · ' +
    'Senadheera 2019 Am J Sports Sci Med (배드민턴 상지 건병증 28%·손목 4%·손 4%, 상지 유연성 루틴 미실시 선수 ↑)';

  /* 급수 → 손목·TFCC 단계 (low 초심~D조 / mid C~B조 / high A조~자강·선수부) */
  function wristTfccTierOf(level) {
    var tier = GRADE_TIER[gradeOf(level)];
    if (tier == null || tier < 0) return 'mid';
    if (tier <= 1) return 'low';
    if (tier <= 3) return 'mid';
    return 'high';
  }

  /* wristTfccGuide(entry, profile)
   *   entry: { weakness, note, plan, done, cond, intensity, pain, todayPains }
   *   → { on, level:'acute'|'pain'|'detail'|'prevent', title, label, minutes, tier, tierLabel, guarded,
   *       perWeekLabel, why[], steps[], cue[], reason, advice, brief, short, line, guardLine, rehabLine,
   *       note, source, sourceShort, stats }
   * 일반 상태는 4단계 예방 루틴(prevent).
   * 손목·손·TFCC·척측·손바닥·손등 키워드가 있으면 상세 루틴(detail).
   * 오늘 손목 통증이나 메모의 통증·뻐근·찌릿은 pain(guarded): 강한 스매시·백핸드 강타·손목 비틀기·무거운 그립 제외.
   * 욱신거림·붓기·비틀기/쥐기 불가는 acute(guarded): 오늘 훈련 중단·척측 보조기 고정 준비·정형외과 진료.
   * 컨디션 4 이하도 강한 스윙·무거운 그립을 빼고 가벼운 안정근·유연성(강도 60%)으로 전환(guarded). */
  function wristTfccGuide(entry, profile) {
    entry = entry || {};
    var prof = guideProfileOf(profile);
    var tier = wristTfccTierOf(prof.level);
    var t = WRIST_TFCC_LOAD.tiers[tier];
    var weak = (entry.weakness || entry.weakSkills || []).filter(Boolean).map(String);
    var done = (entry.done || []).filter(Boolean).map(String);
    var noteText = String(entry.note != null ? entry.note : (entry.text || ''));
    var planText = String(entry.plan != null ? entry.plan
      : (entry.trainingPlan != null ? entry.trainingPlan : (entry.trainPlan || '')));
    var pains = (entry.pain || []).filter(Boolean).map(String);
    var todayPains = (entry.todayPains || entry.pain || []).filter(Boolean).map(String);
    var painAll = U.uniq(pains.concat(todayPains));
    var cond = entry.cond == null || entry.cond === '' ? null : Number(entry.cond);

    function wordIn(text, list) {
      var low = String(text).toLowerCase();
      for (var x = 0; x < list.length; x++) {
        if (low.indexOf(String(list[x]).toLowerCase()) >= 0) return list[x];
      }
      return '';
    }
    function areaIn(list) {
      for (var x = 0; x < list.length; x++) {
        if (WRIST_TFCC_LOAD.painAreas.indexOf(String(list[x])) >= 0) return String(list[x]);
      }
      return '';
    }
    var todayWrist = areaIn(todayPains);
    var pastWrist = areaIn(painAll);
    var noteWord = wordIn(noteText, WRIST_TFCC_LOAD.words);
    var wristNote = wordIn(noteText, ['손목', 'TFCC', 'tfcc', '척측', '손바닥', '손등', '손가락', '새끼손가락', '새끼 손가락', 'DRUJ', 'druj']);
    var weakWord = '';
    for (var i = 0; i < weak.length && !weakWord; i++) {
      var ww = wordIn(weak[i], WRIST_TFCC_LOAD.words);
      if (ww) weakWord = weak[i];
    }
    var doneWord = '';
    for (var d = 0; d < done.length && !doneWord; d++) {
      var dd = wordIn(done[d], WRIST_TFCC_LOAD.words);
      if (dd) doneWord = done[d];
    }
    var planWord = wordIn(planText, WRIST_TFCC_LOAD.words);
    var acuteWord = wordIn(noteText, WRIST_TFCC_LOAD.acuteWords);
    var painWord = wordIn(noteText, WRIST_TFCC_LOAD.painWords);

    var context = !!todayWrist || !!pastWrist || !!noteWord || !!weakWord || !!doneWord || !!planWord;
    var acute = !!acuteWord && (!!wristNote || !!todayWrist || !!pastWrist || !!noteWord);
    var painNow = !acute && (!!todayWrist || (!!context && !!painWord));
    var detail = !acute && !painNow && (!!pastWrist || !!wristNote || !!noteWord || !!weakWord || !!doneWord || !!planWord);
    var lowCond = cond != null && cond <= WRIST_TFCC_LOAD.condGuardMax;
    var level = acute ? 'acute' : (painNow ? 'pain' : (detail ? 'detail' : 'prevent'));
    var guarded = acute || painNow || lowCond;
    var minutes = acute ? 0
      : (painNow || lowCond) ? WRIST_TFCC_LOAD.painMinutes
        : (detail ? WRIST_TFCC_LOAD.detailMinutes : WRIST_TFCC_LOAD.minutes);

    var why = [];
    if (todayWrist) why.push('오늘 ' + todayWrist + ' 통증');
    else if (pastWrist) why.push('최근 일지 ' + pastWrist + ' 통증');
    if (noteWord && (acuteWord || painWord)) why.push('메모 ‘' + noteWord + '’');
    else if (wristNote) why.push('메모 ‘' + wristNote + '’');
    else if (noteWord) why.push('메모 ‘' + noteWord + '’');
    if (acuteWord && why.indexOf('메모 ‘' + (noteWord || acuteWord) + '’') < 0) why.push('메모 ‘' + acuteWord + '’');
    if (weakWord) why.push('약점 ' + weakWord);
    if (doneWord) why.push('완료훈련 ' + doneWord);
    if (planWord) why.push('훈련계획 ‘' + planWord + '’');
    if (lowCond) why.push('컨디션 ' + cond);

    var line = '척측 손목 통증 환자를 대상으로 한 무작위 대조시험에서 척측 지지 보조기 단독과 보조기 + 강화운동 모두 통증·기능·악력을 유의하게 개선했습니다. ' +
      'TFCC 의심 척측 손목 통증에서는 4주 고정 → 3~4주 DRUJ 동적 안정근 강화 → 4주 협응 재훈련으로 이어지는 단계별 보존 재활이 통증을 평균 4점 줄이고 1년 안에 수술로 이어진 경우가 없었습니다. ' +
      '배드민턴 선수의 상지 건병증은 28%(손목 4%·손 4%)였고, 상지 유연성 루틴을 하지 않는 선수에서 더 높았습니다.';
    var cue = [
      '① 손목 새끼손가락 쪽(척측)이 아프면 4주 동안 척측 지지 보조기로 지지하고, 강한 스매시·백핸드 강타·손목 비틀기를 먼저 쉽니다.',
      '② DRUJ(아래팔 두 뼈의 회전 관절)를 잡아 주는 동적 안정근을 손목 중립 버티기 5초부터 강화하세요.',
      '③ 상지 유연성 루틴을 웜업·쿨다운에 꼭 넣으세요 — 유연성 루틴을 하지 않는 선수에서 상지 건병증이 더 높았습니다.',
      '④ 단계는 4주 지지 → 3~4주 DRUJ 동적 안정근 → 4주 협응 재훈련 순서이고, 각 단계에서 통증 3/10 이하가 유지될 때만 올립니다.',
      '⑤ ' + t.cue
    ];
    if (guarded && !acute) {
      var cueWord = noteWord || painWord;
      var cueLead = painNow
        ? (todayWrist ? '오늘 ' + todayWrist + ' 통증이 있어' : '메모의 ‘' + cueWord + '’' + withJosa(cueWord, '이', '가') + ' 있어')
        : '컨디션 ' + cond + '이라';
      cue.push('오늘은 ' + cueLead + ' 강한 스매시·백핸드 강타·손목 비틀기·무거운 그립은 빼고 척측 지지와 가벼운 안정근·유연성으로 강도를 ' +
        WRIST_TFCC_LOAD.guardSpeedPct + '%로 낮춥니다. 통증이 ' + WRIST_TFCC_LOAD.painSafeMax + '/10을 넘으면 그 자리에서 멈추세요.');
    }

    if (acute) {
      var aSteps = WRIST_TFCC_LOAD.acuteSteps.map(function (s) { return { name: s.name, how: s.how }; });
      var aTrigger = todayWrist ? '오늘 ' + withJosa(todayWrist, '을', '를') + ' 아픈 부위로 남겼어요.'
        : '메모에 ‘' + (acuteWord || noteWord) + '’라고 적었어요.';
      return {
        on: true,
        level: level,
        title: WRIST_TFCC_LOAD.title,
        label: '급성 — 오늘 훈련 중단 · 정형외과 진료',
        minutes: 0,
        tier: tier,
        tierLabel: t.label,
        guarded: true,
        perWeekLabel: WRIST_TFCC_LOAD.perWeekLabel,
        why: why,
        steps: aSteps,
        cue: cue,
        reason: aTrigger + ' 손목 척측 욱신거림·붓기·비틀기/쥐기 불가는 훈련보다 보호가 먼저예요. 오늘은 라켓을 쉬고 척측 보조기 고정 준비와 정형외과 진료를 먼저 하세요.',
        advice: '오늘은 훈련 중단 — 손목 척측 욱신거림·붓기·비틀기/쥐기 불가가 있으면 정형외과 진료 먼저.',
        brief: '손목·TFCC 급성 — 오늘 훈련 중단, 척측 보조기 고정 준비·정형외과 진료.',
        short: '손목·TFCC 급성 — 오늘 훈련 중단, 척측 보조기 고정 준비·정형외과 진료.',
        line: line,
        guardLine: (todayWrist ? '오늘 ' + todayWrist + ' 통증이 있어'
          : '메모 ‘' + (acuteWord || noteWord) + '’' + withJosa(acuteWord || noteWord, '이', '가') + ' 있어') +
          ' 오늘은 스매시·백핸드·손목 비틀기를 즉시 중단합니다. ' + PAIN_RULE.stop +
          ' 붓기·걸림·쥐기 불가가 있으면 정형외과 진료를 받으세요.',
        rehabLine: '손목·TFCC 급성 — 오늘 훈련 중단, 척측 보조기 고정 준비·정형외과 진료.',
        note: '욱신거림이나 붓기가 있으면 억지로 스트레칭하거나 돌리지 마세요. 가벼운 통증만 있고 ' +
          WRIST_TFCC_LOAD.painSafeMax + '/10 이하로 내려오면 4주 지지·DRUJ 안정근 1단계부터 다시 시작합니다.',
        source: WRIST_TFCC_LOAD.source,
        sourceShort: WRIST_TFCC_LOAD.sourceShort,
        stats: WRIST_TFCC_LOAD_STATS
      };
    }

    if (painNow) {
      var pSteps = WRIST_TFCC_LOAD.painSteps.map(function (s) { return { name: s.name, how: s.how }; });
      var pNoteBase = '메모에 ‘' + (noteWord || painWord) + '’';
      var pTrigger = todayWrist ? '오늘 ' + withJosa(todayWrist, '을', '를') + ' 아픈 부위로 남겼어요.'
        : withJosa(pNoteBase, '이', '가') + ' 적혀 있어요.';
      return {
        on: true,
        level: level,
        title: WRIST_TFCC_LOAD.title,
        label: '통증 — 가벼운 안정근·유연성 · 약 ' + WRIST_TFCC_LOAD.painMinutes + '분',
        minutes: WRIST_TFCC_LOAD.painMinutes,
        tier: tier,
        tierLabel: t.label,
        guarded: true,
        perWeekLabel: WRIST_TFCC_LOAD.perWeekLabel,
        why: why,
        steps: pSteps,
        cue: cue,
        reason: pTrigger + ' 손목 척측 통증·뻐근함이 있을 때는 강한 스매시·백핸드 강타·손목 비틀기·무거운 그립을 피하고, 척측 지지와 통증 없는 범위의 가벼운 DRUJ 안정근·상지 유연성으로 지켜 주는 게 먼저예요.',
        advice: '오늘은 강한 스매시·백핸드 강타·손목 비틀기·무거운 그립 제외 — 통증 3/10 이하 척측 지지 + 손목 중립 버티기 5초 × 8회 × 2세트 + 유연성 스트레칭.',
        brief: '손목·TFCC 통증 — 강한 스매시·백핸드·손목 비틀기 제외, 척측 지지 + 가벼운 안정근·유연성 · 약 ' + WRIST_TFCC_LOAD.painMinutes + '분.',
        short: '손목·TFCC 통증 — 강한 스매시·백핸드·손목 비틀기 제외, 척측 지지 + 가벼운 안정근·유연성.',
        line: line,
        guardLine: (todayWrist ? '오늘 ' + todayWrist + ' 통증으로'
          : '메모의 ‘' + (noteWord || painWord) + '’' + withJosa(noteWord || painWord, '으로', '로')) +
          ' 오늘은 강한 스매시·백핸드 강타·손목 비틀기·무거운 그립을 제외하고 척측 지지·가벼운 안정근·유연성만 합니다. ' + PAIN_RULE.stop +
          ' 통증이 3/10을 넘으면 그 자리에서 멈추세요.',
        rehabLine: '손목·TFCC 통증 — 오늘은 강한 스매시·백핸드·손목 비틀기 제외, 척측 지지·가벼운 안정근만.',
        note: '통증이 있는 날은 무게를 욕심내지 말고 통증 3/10 이하에서만 하세요. ' +
          '통증이 3/10을 넘거나 붓기·걸림·쥐기 불가가 있으면 훈련을 멈추고 진료를 먼저 받으세요.',
        source: WRIST_TFCC_LOAD.source,
        sourceShort: WRIST_TFCC_LOAD.sourceShort,
        stats: WRIST_TFCC_LOAD_STATS
      };
    }

    var light = lowCond;
    var steps;
    if (light) {
      steps = WRIST_TFCC_LOAD.lightSteps.map(function (s) { return { name: s.name, how: s.how }; });
    } else {
      steps = [
        { name: detail ? t.detailBrace : t.brace, how: t.braceHow },
        { name: detail ? t.detailStrength : t.strength, how: t.strengthHow },
        { name: t.flex, how: t.flexHow },
        { name: t.ret, how: t.retHow }
      ];
    }
    var trigger2 = weakWord ? '오늘 약점으로 ‘' + weakWord + '’를 골랐어요.'
      : wristNote ? '오늘 메모에 ‘' + wristNote + '’라고 적었어요.'
        : noteWord ? '오늘 메모에 ‘' + noteWord + '’라고 적었어요.'
          : pastWrist ? '최근 일지에서 ' + withJosa(pastWrist, '을', '를') + ' 아픈 부위로 남겼어요.'
            : doneWord ? '오늘 완료훈련에 ‘' + doneWord + '’를 넣었어요.'
              : planWord ? '오늘 훈련계획에 ‘' + planWord + '’가 들어 있어요.'
                : '오늘은 손목 메모가 없어요.';
    var reason = trigger2 + (light
      ? ' 컨디션이 ' + WRIST_TFCC_LOAD.condGuardMax + ' 이하라 강한 스매시·손목 비틀기·무거운 그립을 빼고 가벼운 안정근·유연성으로 강도를 ' + WRIST_TFCC_LOAD.guardSpeedPct + '%로 낮춥니다.'
      : detail ? ' 손목·TFCC 키워드가 있어 4단계 상세 루틴으로 — 척측 지지·부하 제한, DRUJ 동적 안정근, 상지 유연성, 단계별 복귀 기준을 지킵니다.'
        : ' 척측 지지 보조기와 단계별 안정화 재활이 통증·기능·악력을 개선했어요. 4단계 예방 루틴으로 손목 척측을 미리 지켜 두세요.');
    var advice = light
      ? '오늘은 컨디션 ' + cond + '이라 강한 스매시·손목 비틀기·무거운 그립은 빼고 척측 지지 + 손목 중립 버티기 5초 × 8회 × 2세트·유연성 스트레칭만 — 통증 3/10 넘으면 멈추기.'
      : detail ? '상세 루틴 4단계 — ' + t.detailStrength + '부터. 상지 유연성·단계별 복귀 기준.'
        : '4단계 예방 — ' + t.strength + '부터. 척측 지지·유연성·단계별 복귀 기준.';
    var brief = light
      ? '손목·TFCC 가드 — 컨디션 ' + cond + ' · 강한 스매시·손목 비틀기 제외, 가벼운 안정근·유연성.'
      : detail ? '손목·TFCC 상세 — ' + t.detailStrength + ' · 상지 유연성·단계별 복귀 기준.'
        : '손목·TFCC 예방 — 4주 지지 → 3~4주 안정화 → 4주 재훈련 · 척측 지지·DRUJ 안정근·상지 유연성.';
    var label = light ? '가드 · 가벼운 안정근·유연성 · 약 ' + WRIST_TFCC_LOAD.lightMinutes + '분'
      : detail ? '상세 안내 · 약 ' + WRIST_TFCC_LOAD.detailMinutes + '분' : WRIST_TFCC_LOAD.label;
    var guardLine = light
      ? '오늘은 컨디션 ' + cond + '이라 강한 스매시·백핸드 강타·손목 비틀기·무거운 그립을 빼고 가벼운 안정근·유연성으로 강도를 ' +
        WRIST_TFCC_LOAD.guardSpeedPct + '%로 낮춥니다. 통증이 ' +
        WRIST_TFCC_LOAD.painSafeMax + '/10을 넘으면 그 자리에서 멈추세요.'
      : '';

    return {
      on: true,
      level: level,
      title: WRIST_TFCC_LOAD.title,
      label: label,
      minutes: minutes,
      tier: tier,
      tierLabel: t.label,
      guarded: guarded,
      perWeekLabel: WRIST_TFCC_LOAD.perWeekLabel,
      why: why,
      steps: steps,
      cue: cue,
      reason: reason,
      advice: advice,
      brief: brief,
      short: brief,
      line: line,
      guardLine: guardLine,
      rehabLine: light ? '손목·TFCC — 오늘은 강도 낮춰 척측 지지·가벼운 안정근·유연성만.'
        : detail ? '손목·TFCC 상세 — ' + steps[0].name + '부터 · 상지 유연성·단계별 복귀 기준.'
          : '손목·TFCC 예방 — 4주 지지 → 3~4주 안정화 → 4주 재훈련 · 척측 지지·DRUJ 안정근·상지 유연성.',
      note: '논문들은 주로 척측 손목 통증 환자를 대상으로 한 연구라 배드민턴 동호인에게 그대로 적용되지는 않아요. ' +
        '4주 지지 → 3~4주 안정근 → 4주 재훈련 순서로, 통증 3/10 이하에서 진행하고 통증이 ' + WRIST_TFCC_LOAD.painSafeMax +
        '/10을 넘거나 붓기·걸림·쥐기 불가가 있으면 훈련을 멈추고 진료를 먼저 받으세요.',
      source: WRIST_TFCC_LOAD.source,
      sourceShort: WRIST_TFCC_LOAD.sourceShort,
      stats: WRIST_TFCC_LOAD_STATS
    };
  }

  /* ---------- 드롭샷·리버스 슬라이스 감각 & 클리어·스매시 준비 자세 통일 — 급수 3단계 × 단식/복식 (bm-v1.225.0) ----------
   * [LIA14] Liao, Pan, Hsueh & Tsai (2014), ISBS Conference Proceedings Archive — 엘리트 남자 8명
   *   300Hz 3D 분석: 리버스 슬라이스 드롭은 일반 드롭보다 어깨 외전이 크고 스매시와 유사한 준비 동작으로
   *   속임수를 만들며, 라켓면 각도에서 유의한 차이가 있었습니다.
   * [KJSB05] Korean Journal of Sport Biomechanics (2005, DOI: 10.5103/kjsb.2005.15.1.221) — 상위 선수는
   *   구간 소요시간이 짧고 임팩트 순간 중심 하강 후 빠른 라켓 헤드 속도로 팔로스루.
   * [CHEN11] Chen & Ku (2011), Sports & Exercise Research (DOI: 10.5297/ser.1304.006) — 포핸드 드롭 vs
   *   클리어 예측 핵심 단서는 수직(상하) 방향 움직임 협응 → 두 샷의 준비 높이와 상체 각도를 통일해야 합니다.
   * [TSAI00] Tsai, Huang, Lin & Chang (2000), ISBS Conference Proceedings Archive — 스매시·클리어·드롭
   *   임팩트 전후 손목 신근 편심 수축 → 손목 신근 강화 병행 권장.
   * 분기: 약점·메모·훈련계획 키워드(드롭·슬라이스·커트·드롭샷·컷·페이크·속임수)가 있으면 weak/note/plan,
   *   없어도 base 단계 기본 접힘 카드. 급수 3단계(low 초심·D조 / mid C조·B조 / high A조·자강·선수부) × 단식/복식.
   * 가드: 컨디션 4 이하 또는 어깨·팔꿈치·손목 통증 → 풀파워 스매시·오버헤드 스윙을 줄이고
   *   강도 60% 폼 체크만(guarded).
   * 같은 입력이면 항상 같은 결과(순수 함수). */
  var DROP_SHOT_DISGUISE = {
    title: '드롭샷 · 리버스 슬라이스 감각 & 준비 자세 통일',
    minutes: { singles: 10, doubles: 8 },
    guardMinutes: { singles: 6, doubles: 5 },
    weakWords: ['드롭샷', '드롭', '리버스 슬라이스', '슬라이스', '커트', '컷', '페이크', '속임수'],
    noteWords: ['드롭샷', '드롭', '리버스 슬라이스', '슬라이스', '커트', '컷', '페이크', '속임수'],
    planWords: ['드롭샷', '드롭', '리버스 슬라이스', '슬라이스', '커트', '컷', '페이크', '속임수'],
    doublesWords: ['복식', '혼복', '혼합', 'doubles'],
    singlesWords: ['단식', 'singles'],
    painAreas: ['어깨', '팔꿈치', '손목'],
    condGuardMax: 4,
    guardSpeedPct: 60,
    tiers: {
      low: {
        label: '초심·D조',
        doubles: {
          sets: '8개 × 2세트',
          line: '초심·D조 복식은 클리어·스매시와 똑같은 준비 자세에서 손목 힘을 빼고 라켓면 각도로만 드롭샷을 떨어뜨리는 감각부터 — 8개 × 2세트.',
          advice: '드롭샷 감각 8개 × 2세트 → 같은 준비로 클리어·드롭샷 반반 8구 × 2세트.',
          drills: [
            { name: '드롭샷 감각 — 라켓면 각도로 떨어뜨리기', sets: '8개 × 2세트',
              how: '클리어·스매시와 똑같은 준비 자세에서 손목 힘을 빼고 라켓면 각도로만 셔틀을 네트 위 낮게 떨어뜨립니다. 처음엔 라켓을 뒤로 크게 빼지 말고, 공이 라켓에 닿는 순간 각도만 조절하세요.' },
            { name: '같은 준비 자세 — 클리어·드롭샷 반반', sets: '8구 × 2세트',
              how: '클리어 4개, 드롭샷 4개를 같은 준비 자세에서 번갈아 칩니다. 파트너가 준비 동작만 보고는 구질을 고르지 못하게 하는 게 목표입니다.' }
          ]
        },
        singles: {
          sets: '8개 × 2세트',
          line: '초심·D조 단식은 포핸드 드롭샷과 클리어의 준비 높이·상체 각도를 똑같이 맞추는 것부터 — 8개 × 2세트.',
          advice: '드롭샷 감각 8개 × 2세트 → 같은 준비로 클리어·드롭샷 번갈아 8구 × 2세트.',
          drills: [
            { name: '드롭샷 감각 — 준비 높이와 상체 각도 통일', sets: '8개 × 2세트',
              how: '포핸드 드롭샷과 클리어를 같은 준비 높이·상체 각도에서 시작합니다. 드롭샷은 임팩트 순간 손목 힘을 빼고 라켓면 각도로 네트 앞에 떨어뜨리세요.' },
            { name: '클리어·드롭샷 같은 준비 — 번갈아 치기', sets: '8구 × 2세트',
              how: '클리어 4개와 드롭샷 4개를 같은 준비 자세로 번갈아 칩니다. 상대가 앞뒤로 움직일 때 내 준비 자세가 매번 같은지 확인하세요.' }
          ]
        }
      },
      mid: {
        label: 'C조·B조',
        doubles: {
          sets: '10구 × 3세트',
          line: 'C조·B조 복식은 스매시처럼 큰 어깨 외전으로 여는 리버스 슬라이스 드롭과, 준비 높이·상체 각도를 통일한 드롭·클리어를 번갈아 — 10구 × 3세트.',
          advice: '리버스 슬라이스 드롭 10구 × 3세트 → 준비 높이·상체 각도 통일 드롭·클리어 10구 × 3세트.',
          drills: [
            { name: '리버스 슬라이스 드롭 — 스매시처럼 큰 어깨 외전 준비', sets: '10구 × 3세트',
              how: '스매시와 비슷한 큰 어깨 외전 준비에서 팔을 바깥으로 돌리는 리버스 슬라이스 드롭을 칩니다. 일반 드롭보다 어깨가 열린 준비 자세로 상대에게 스매시처럼 보이게 하고, 임팩트에서 라켓면 각도로만 방향을 바꾸세요.' },
            { name: '준비 높이·상체 각도 통일 — 드롭 vs 클리어', sets: '10구 × 3세트',
              how: '드롭과 클리어의 준비 높이와 상체 각도를 똑같이 맞춥니다. 상하 움직임 협응이 구질 예측의 핵심 단서라, 준비 전까지 몸이 위아래로 미리 움직이지 않게 하세요.' }
          ]
        },
        singles: {
          sets: '10개 × 3세트',
          line: 'C조·B조 단식은 리버스 슬라이스 드롭으로 스매시 같은 준비를 만들고, 임팩트 순간 중심 하강 뒤 빠른 라켓 헤드로 팔로스루 — 10개 × 3세트.',
          advice: '리버스 슬라이스 드롭 10개 × 3세트 → 드롭·클리어 준비 통일 10구 × 3세트.',
          drills: [
            { name: '리버스 슬라이스 드롭 — 스매시 같은 준비로 속임수', sets: '10개 × 3세트',
              how: '스매시와 유사한 큰 어깨 외전 준비로 리버스 슬라이스 드롭을 넣습니다. 임팩트 순간 중심을 살짝 낮추고 라켓면 각도를 바꿔 상대가 방향을 늦게 읽게 하세요.' },
            { name: '드롭·클리어 준비 통일 — 임팩트 뒤 빠른 팔로스루', sets: '10구 × 3세트',
              how: '드롭과 클리어를 같은 준비 높이·상체 각도에서 번갈아 치고, 임팩트 뒤 라켓 헤드가 빠르게 따라 나오게 합니다. 상위 선수처럼 구간을 짧게 가져가는 연습입니다.' }
          ]
        }
      },
      high: {
        label: 'A조~자강·선수부',
        doubles: {
          sets: '12구 × 3세트',
          line: 'A조~자강·선수부 복식은 스매시·드롭샷·리버스 슬라이스 세 구질을 같은 준비 동작에서 가르고, 페이크 뒤 빠른 라켓 헤드 팔로스루까지 — 12구 × 3세트.',
          advice: '스매시·리버스 슬라이스·드롭샷 같은 준비 12구 × 3세트 → 페이크·빠른 팔로스루 12구 × 3세트.',
          drills: [
            { name: '스매시·드롭·리버스 슬라이스 3구질 같은 준비', sets: '12구 × 3세트',
              how: '스매시·드롭샷·리버스 슬라이스 드롭을 한 준비 동작에서 갈라 칩니다. 큰 어깨 외전과 라켓면 각도 차이만으로 세 구질이 나오게 하고, 상대가 먼저 움직이는지 확인하세요.' },
            { name: '페이크 → 드롭샷 + 빠른 라켓 헤드 팔로스루', sets: '12구 × 3세트',
              how: '스매시 준비로 상대를 뒤로 붙게 한 뒤 페이크에서 드롭샷으로 방향을 바꿉니다. 임팩트 순간 중심 하강과 빠른 라켓 헤드 속도로 이어 가고, 손목 신근 편심 강화(15회 × 3세트)를 함께 넣으세요.' }
          ]
        },
        singles: {
          sets: '12개 × 3세트',
          line: 'A조~자강·선수부 단식은 스매시·클리어·드롭·리버스 슬라이스를 모두 같은 준비 높이·상체 각도에서 시작해 임팩트 순간 라켓면 각도와 속도로만 가르고, 손목 신근 편심 강화를 병행 — 12개 × 3세트.',
          advice: '네 구질 같은 준비 12개 × 3세트 → 중심 하강·빠른 팔로스루 12구 × 3세트 + 손목 신근 편심 강화.',
          drills: [
            { name: '스매시·클리어·드롭·리버스 슬라이스 같은 준비', sets: '12개 × 3세트',
              how: '네 구질을 모두 같은 준비 높이와 상체 각도에서 시작해 임팩트 순간 라켓면 각도와 속도로만 나눕니다. 어깨 외전이 커 보이는 리버스 슬라이스로 상대 첫발을 늦추세요.' },
            { name: '중심 하강 → 빠른 팔로스루 · 손목 신근 편심 강화', sets: '12구 × 3세트',
              how: '임팩트 순간 중심을 살짝 낮추고 빠른 라켓 헤드 속도로 팔로스루하는 패턴을 반복합니다. 임팩트 전후로 손목 신근이 편심 수축하므로 손목 신근 편심 강화를 함께 하세요.' }
          ]
        }
      }
    },
    guardDrills: {
      doubles: {
        name: '폼 체크 — 같은 준비 자세로 가벼운 드롭샷만 (강도 60%)',
        sets: { low: '6개 × 1세트', mid: '8개 × 2세트', high: '10개 × 2세트' },
        how: '컨디션이 낮거나 어깨·팔꿈치·손목이 아픈 날은 풀파워 스매시와 오버헤드 스윙 횟수를 줄이고 강도 60%로 폼만 확인합니다. 같은 준비 자세에서 가벼운 드롭샷을 넣어 보고, 통증이 3/10을 넘으면 그 자리에서 멈추세요.'
      },
      singles: {
        name: '폼 체크 — 같은 준비 자세로 가벼운 드롭샷만 (강도 60%)',
        sets: { low: '6개 × 1세트', mid: '8개 × 2세트', high: '10개 × 2세트' },
        how: '컨디션이 낮거나 어깨·팔꿈치·손목이 아픈 날은 풀파워 스매시·오버헤드 스윙 횟수를 줄이고 강도 60%로 폼만 확인합니다. 같은 준비 자세에서 가벼운 드롭샷을 넣어 보고, 통증이 3/10을 넘으면 그 자리에서 멈추세요.'
      }
    }
  };
  var DROP_SHOT_DISGUISE_STATS = {
    minutesSingles: DROP_SHOT_DISGUISE.minutes.singles,
    minutesDoubles: DROP_SHOT_DISGUISE.minutes.doubles,
    guardMinutesSingles: DROP_SHOT_DISGUISE.guardMinutes.singles,
    guardMinutesDoubles: DROP_SHOT_DISGUISE.guardMinutes.doubles,
    condGuardMax: DROP_SHOT_DISGUISE.condGuardMax,
    guardSpeedPct: DROP_SHOT_DISGUISE.guardSpeedPct,
    eliteN: 8, samplingHz: 300,
    liaoYear: 2014, kjsbYear: 2005, chenYear: 2011, tsaiYear: 2000,
    tiers: 3, disciplines: 2, doiCount: 2, isbsCount: 2
  };
  DROP_SHOT_DISGUISE.source = 'Liao, Pan, Hsueh & Tsai, ISBS Conference Proceedings Archive 2014 (리버스 슬라이스 드롭 3D 분석) · ' +
    'Korean Journal of Sport Biomechanics 2005 (DOI: 10.5103/kjsb.2005.15.1.221) · ' +
    'Chen & Ku, Sports & Exercise Research 2011 (DOI: 10.5297/ser.1304.006) · ' +
    'Tsai, Huang, Lin & Chang, ISBS Conference Proceedings Archive 2000 (임팩트 전후 손목 신근 편심 수축)';
  DROP_SHOT_DISGUISE.sourceShort = '참고 논문 · Liao 2014 ISBS (엘리트 남자 8명 300Hz 3D: 리버스 슬라이스 드롭은 어깨 외전↑·스매시 준비와 유사·라켓면 각도 차이) · ' +
    '한국운동역학회지 2005 (상위 선수 구간 시간↓·중심 하강 후 빠른 라켓 헤드 팔로스루) · ' +
    'Chen & Ku 2011 Sports & Exercise Research (드롭·클리어 예측 단서는 수직 움직임 협응 → 준비 높이·상체 각도 통일) · ' +
    'Tsai 2000 ISBS (스매시·클리어·드롭 임팩트 전후 손목 신근 편심 → 손목 신근 강화 병행)';

  /* 급수 → 드롭샷·리버스 슬라이스 단계 (low 초심·D조 / mid C조·B조 / high A조~자강·선수부) */
  function dropShotTierOf(level) {
    var tier = GRADE_TIER[gradeOf(level)];
    if (tier == null || tier < 0) return 'mid';
    if (tier <= 1) return 'low';
    if (tier <= 3) return 'mid';
    return 'high';
  }

  /* 종목 문자열 → 'doubles' | 'singles' */
  function dropShotModeOf(discipline) {
    var s = String(discipline || '').toLowerCase();
    if (s.indexOf('단식') >= 0 || s.indexOf('single') >= 0) return 'singles';
    for (var i = 0; i < DROP_SHOT_DISGUISE.doublesWords.length; i++) {
      if (s.indexOf(String(DROP_SHOT_DISGUISE.doublesWords[i]).toLowerCase()) >= 0) return 'doubles';
    }
    return 'singles';
  }

  /* dropShotDisguiseGuide(entry, profile)
   *   entry: { weakness, note, plan, done, cond, intensity, pain, todayPains }
   *   profile: { level, discipline } (급수 문자열 하나만 넘겨도 됨)
   *   → { on, level:'weak'|'note'|'plan'|'base', title, label, minutes, tier, tierLabel, mode,
   *       disciplineLabel, guarded, why[], cue[], drills[], reason, advice, brief, short, line, guardLine,
   *       rehabLine, note, source, sourceShort, stats }
   * 약점·메모·훈련계획에 드롭·슬라이스·커트·드롭샷·컷·페이크·속임수 키워드가 있으면 weak/note/plan,
   * 없어도 base 단계 기본 접힘 카드로 열람합니다.
   * 컨디션 4 이하 또는 어깨·팔꿈치·손목 통증이면 풀파워 스매시·오버헤드 스윙을 줄이고
   * 강도 60% 폼 체크만 합니다(guarded). */
  function dropShotDisguiseGuide(entry, profile) {
    entry = entry || {};
    var prof = guideProfileOf(profile);
    var tier = dropShotTierOf(prof.level);
    var t = DROP_SHOT_DISGUISE.tiers[tier];
    var weak = (entry.weakness || entry.weakSkills || []).filter(Boolean).map(String);
    var noteText = String(entry.note != null ? entry.note : (entry.text || ''));
    var planText = String(entry.plan != null ? entry.plan
      : (entry.trainingPlan != null ? entry.trainingPlan : (entry.trainPlan || '')));
    var cond = entry.cond == null || entry.cond === '' ? null : Number(entry.cond);
    var discipline = String(prof.discipline || entry.discipline || '');
    var mode = dropShotModeOf(discipline);
    var disciplineLabel = mode === 'doubles' ? '복식' : '단식';
    var minutes = DROP_SHOT_DISGUISE.minutes[mode];
    var pains = U.uniq((entry.pain || []).concat(entry.todayPains || []).filter(Boolean));
    var todayPains = (entry.todayPains || entry.pain || []).filter(Boolean);

    function wordIn(text, list) {
      for (var x = 0; x < list.length; x++) if (String(text).indexOf(list[x]) >= 0) return list[x];
      return '';
    }
    var weakHit = '';
    for (var i = 0; i < weak.length && !weakHit; i++) {
      var ww = wordIn(weak[i], DROP_SHOT_DISGUISE.weakWords);
      if (ww) weakHit = weak[i];
    }
    var word = wordIn(noteText, DROP_SHOT_DISGUISE.noteWords);
    var planWord = wordIn(planText, DROP_SHOT_DISGUISE.planWords);
    var level = weakHit ? 'weak' : (word ? 'note' : (planWord ? 'plan' : 'base'));

    var todayPain = '';
    DROP_SHOT_DISGUISE.painAreas.forEach(function (p) { if (!todayPain && todayPains.indexOf(p) >= 0) todayPain = p; });
    var pastPain = '';
    DROP_SHOT_DISGUISE.painAreas.forEach(function (p) { if (!pastPain && pains.indexOf(p) >= 0) pastPain = p; });
    var notePain = '';
    if (noteText) {
      for (var pa = 0; pa < DROP_SHOT_DISGUISE.painAreas.length && !notePain; pa++) {
        var area = DROP_SHOT_DISGUISE.painAreas[pa];
        var areaAt = noteText.indexOf(area);
        if (areaAt >= 0) {
          var around = noteText.slice(areaAt, areaAt + area.length + 6);
          if (/통증|아프|아파|아픈|뻐근|당김|당겨|쑤시/.test(around)) notePain = area;
        }
      }
    }
    var painHit = todayPain || notePain || pastPain;
    var lowCond = cond != null && cond <= DROP_SHOT_DISGUISE.condGuardMax;
    var guarded = !!painHit || lowCond;

    var why = [];
    if (weakHit) why.push('약점 ' + weakHit);
    if (word) why.push('메모 ‘' + word + '’');
    if (planWord) why.push('훈련계획 ‘' + planWord + '’');
    if (painHit) why.push(painHit + ' 통증');
    if (lowCond) why.push('컨디션 ' + cond);

    var line = '엘리트 남자 8명을 300Hz 3D 동작분석으로 본 연구에서 리버스 슬라이스 드롭은 일반 드롭보다 어깨 외전이 크고 스매시와 유사한 준비 동작으로 속임수를 만들었고, 라켓면 각도에서도 유의한 차이가 있었습니다. ' +
      '한국운동역학회지 2005 연구에서는 상위 선수가 구간 소요시간이 짧고 임팩트 순간 중심을 살짝 낮춘 뒤 빠른 라켓 헤드 속도로 팔로스루했습니다. ' +
      '포핸드 드롭과 클리어를 예측할 때 핵심 단서는 수직(상하) 방향 움직임 협응이어서 두 샷의 준비 높이와 상체 각도를 통일해야 합니다. ' +
      '스매시·클리어·드롭 모두 임팩트 전후 손목 신근이 편심으로 수축하므로 손목 신근 강화도 함께 하세요.';
    var cue = [
      '① 드롭샷·클리어·스매시 모두 같은 준비 높이와 상체 각도에서 시작하세요 — 상하 움직임 협응이 구질 예측의 핵심 단서입니다.',
      '② 리버스 슬라이스 드롭은 스매시처럼 큰 어깨 외전(팔을 바깥으로 여는 준비)으로 시작하고, 라켓면 각도로만 방향을 바꿔 속임수를 만드세요.',
      '③ 페이크를 쓸 때는 스매시 준비와 같은 폼을 끝까지 유지하고, 임팩트 순간에만 라켓면 각도를 바꿉니다.',
      '④ 임팩트 순간 중심을 살짝 낮춘 뒤 빠른 라켓 헤드 속도로 팔로스루하세요 — 상위 선수의 공통점입니다.',
      '⑤ 스매시·클리어·드롭 모두 임팩트 전후로 손목 신근이 편심 수축하므로 손목 신근 편심 강화(15회 × 3세트)를 함께 하세요.',
      tier === 'low' ? '⑥ 초심·D조는 라켓을 크게 빼지 말고 같은 준비 자세에서 라켓면 각도로만 떨어뜨리는 감각부터 — 네트 위 낮게.'
        : tier === 'mid' ? '⑥ C조·B조는 리버스 슬라이스로 스매시 같은 준비를 보여 주고, 드롭·클리어 준비 높이와 상체 각도를 통일하세요.'
          : '⑥ A조~자강·선수부는 스매시·클리어·드롭·리버스 슬라이스 네 구질을 한 준비 동작에서 가르고, 손목 신근 편심 강화까지 병행하세요.',
      mode === 'doubles' ? '⑦ 복식은 앞사람과 준비 자세가 겹치지 않게 높이를 맞추고, 리버스 슬라이스·페이크로 상대 첫발을 늦춰 후위 파트너 공격을 만들어 가세요.'
        : '⑦ 단식은 같은 준비 자세에서 클리어와 드롭샷을 번갈아 써 상대를 앞뒤로 움직이게 하세요.'
    ];
    if (guarded) {
      cue.push('오늘은 ' + (painHit ? painHit + ' 통증' : '컨디션 ' + cond) + '이 있어 풀파워 스매시·오버헤드 스윙 횟수를 줄이고 가벼운 폼 체크로 강도를 ' +
        DROP_SHOT_DISGUISE.guardSpeedPct + '%로 낮춥니다.' + (painHit ? ' ' + PAIN_RULE.stop : '') + ' 통증이 3/10을 넘으면 멈추세요.');
    }

    var d = t[mode];
    var drills, advice, label, guardLine, rehabLine, brief;
    if (guarded) {
      var gd = DROP_SHOT_DISGUISE.guardDrills[mode];
      drills = [{ name: gd.name, sets: gd.sets[tier] || gd.sets.mid, how: gd.how }];
      minutes = DROP_SHOT_DISGUISE.guardMinutes[mode];
      advice = '오늘은 ' + drills[0].name + ' ' + drills[0].sets + ' — 같은 준비 자세 폼만, 통증 3/10 넘으면 멈추기.';
      label = '가드 · 폼 체크 60% · 약 ' + minutes + '분';
      guardLine = '오늘은 ' + (painHit ? painHit + ' 통증' : '컨디션 ' + cond) + '이 있어 풀파워 스매시·오버헤드 스윙 횟수를 줄이고 가벼운 폼 체크로 강도를 ' +
        DROP_SHOT_DISGUISE.guardSpeedPct + '%로 낮춥니다.' + (painHit ? ' ' + PAIN_RULE.stop : '');
      rehabLine = '드롭샷·리버스 슬라이스 — 오늘은 강도 ' + DROP_SHOT_DISGUISE.guardSpeedPct + '% 폼 체크 ' + drills[0].sets + '만.';
      brief = '드롭샷 위장 — 강도 ' + DROP_SHOT_DISGUISE.guardSpeedPct + '% · 폼 체크 · ' + t.label + ' · ' + drills[0].sets + '.';
    } else {
      drills = d.drills.map(function (x) { return { name: x.name, sets: x.sets, how: x.how }; });
      advice = d.advice;
      label = (mode === 'doubles' ? '리버스 슬라이스·페이크 위장' : '드롭샷·준비 자세 통일') + ' · 약 ' + minutes + '분';
      guardLine = '';
      rehabLine = '드롭샷·리버스 슬라이스 — ' + drills[0].name + ' ' + drills[0].sets + ' → 같은 준비 자세에서 클리어·스매시와 번갈아.';
      brief = '드롭샷 위장 — ' + (mode === 'doubles' ? '리버스 슬라이스·페이크' : '드롭샷·준비 자세 통일') +
        ' · ' + t.label + ' · ' + drills[0].sets + '.';
    }

    var trigger = level === 'weak' ? '오늘 약점으로 ‘' + weakHit + '’를 골랐어요.'
      : level === 'note' ? '오늘 메모에 ‘' + word + '’라고 적었어요.'
        : level === 'plan' ? '오늘 훈련계획에 ‘' + planWord + '’가 들어 있어요.'
          : '오늘은 드롭샷 메모가 없어 기본 드롭샷 가이드로 보여요.';
    var reason = trigger + ' ' + line;

    return {
      on: true,
      level: level,
      title: DROP_SHOT_DISGUISE.title,
      label: label,
      minutes: minutes,
      tier: tier,
      tierLabel: t.label,
      mode: mode,
      disciplineLabel: disciplineLabel,
      guarded: guarded,
      why: why,
      cue: cue,
      drills: drills,
      reason: reason,
      advice: advice,
      brief: brief,
      short: brief,
      line: guarded
        ? '오늘은 같은 준비 자세에서 가벼운 드롭샷 폼 체크만 하고, 풀파워 스매시·오버헤드 스윙은 쉬세요. 통증이 3/10을 넘으면 그 자리에서 멈춥니다.'
        : d.line,
      guardLine: guardLine,
      rehabLine: rehabLine,
      note: '논문들은 엘리트 선수의 동작 분석이라 동호인 경기에서는 수치가 조금 다를 수 있어요. ' +
        '같은 준비 자세를 유지해도 임팩트에서 무리하게 비틀지 말고, 어깨·팔꿈치·손목이 아프면 강도를 낮추고 통증이 3/10을 넘으면 멈추세요.',
      source: DROP_SHOT_DISGUISE.source,
      sourceShort: DROP_SHOT_DISGUISE.sourceShort,
      stats: DROP_SHOT_DISGUISE_STATS
    };
  }
  /* ---------- 발바닥·족저근막 보호 & 발 아치·내재근 강화 — 급수 3단계 (bm-v1.228.0) ----------
   * [HUF16] Huffer, Hing, Newton & Clair (2016), Physical Therapy in Sport
   *   (DOI: 10.1016/j.ptsp.2016.08.008 · PMID: 27692740) — 체계적 문헌고찰: 단족근 운동(Short Foot Exercise)과
   *   발뒤꿈치 들기 변형이 발 안쪽 내재근(IFM)을 강화. 선행 무작위 대조시험에서 3개월 발 기능 지수(FFI) 29점 개선.
   * [LYN12] Lynn, Padilla & Tsang (2012), Journal of Sport Rehabilitation
   *   (DOI: 10.1123/jsr.21.4.327 · PMID: 22715143) — 4주 무작위 대조시험: 단족근 운동이 타월 컬보다
   *   동적 균형(안쪽·바깥쪽 흔들림) 개선에 효과적, 우세/비우세 다리 불균형 주의.
   * [MUL13] Mulligan & Cook (2013), Manual Therapy
   *   (DOI: 10.1016/j.math.2013.02.007 · PMID: 23632367) — 내측 세로 아치(MLA) 형태와 동적 기능 개선.
   * [XU25] Xu, Hertel, Kuenze, Jaffri, Soland & Saliba (2025), Medicine & Science in Sports & Exercise
   *   (DOI: 10.1249/01.mss.0001161220.26940.27) — 족저근막병증 8주 재활 무작위 대조시험(n=33):
   *   마사지볼 이완 · 발가락 들기 카프레이즈 · 종아리/발바닥 스트레칭으로 내재근 근력 유의 향상(p<0.001).
   * 분기: prevent(일반 — 4단계 예방 루틴: 부하 조절 → 단족근·발가락 들기 → 카프레이즈 → 마사지볼·스트레칭, 약 10분) /
   *   detail(발바닥·족저·족저근막·아치·뒤꿈치·아침 첫발·아침 첫 걸음 키워드 — 4단계 상세 루틴, 약 12분) /
   *   pain(오늘 발바닥 통증 또는 메모 통증 — 점프 스매시·깊은 런지·연속 스플릿 스텝 제외, 가벼운 단족근·마사지볼·스트레칭, 약 8분) /
   *   acute(욱신거림·붓기·보행 파행·디딜 수 없음 — 오늘 훈련 중단·냉찜질·정형외과 진료, 0분).
   * 가드: 컨디션 4 이하도 점프 스매시·깊은 런지·연속 스플릿 스텝을 빼고 가벼운 단족근·스트레칭(강도 60%).
   * 레드 플래그: 2주 이상 아침 첫발 통증 지속·보행 파행·심한 부종 → 정형외과 진료 권장.
   * 같은 입력이면 항상 같은 결과(순수 함수). */
  var PLANTAR_FASCIA_LOAD = {
    title: '발바닥·족저근막 보호 · 발 아치 & 내재근 강화',
    label: '4단계 예방 · 단족근·카프레이즈·마사지볼',
    minutes: 10,
    detailMinutes: 12,
    painMinutes: 8,
    lightMinutes: 8,
    painSafeMax: 3,
    condGuardMax: 4,
    guardSpeedPct: 60,
    redFlagWeeks: 2,
    rehabWeeks: 8,
    perWeekLabel: '4주 단족근·아치 → 4주 카프레이즈·스트레칭 (총 8주)',
    words: ['족저근막', '족저', '발바닥', '아치', '뒤꿈치', '아침 첫발', '아침 첫 걸음', '아침 첫걸음', '발가락', '내재근', '단족근', '발뒤꿈치'],
    painWords: ['통증', '아파', '아프', '아픈', '뻐근', '찌릿', '쑤시', '당김', '당겨', '시큰', '불편', '아침에 아'],
    acuteWords: ['욱신', '붓', '부어', '부었', '부종', '파행', '절뚝', '디딜 수 없', '내딛기 힘', '걸을 수 없', '체중을 못', '땅을 못'],
    redFlagWords: ['2주', '파행', '절뚝', '부종', '심하게 붓', '많이 붓', '계속 아', '매일 아'],
    painAreas: ['발바닥', '발', '뒤꿈치'],
    tiers: {
      low: {
        label: '초심~D조',
        load: '부하 조절 — 점프 스매시·깊은 런지 절반, 착지는 발바닥 전체로',
        detailLoad: '부하 조절 — 점프 스매시·깊은 런지 절반, 착지는 발바닥 전체로 소리 없이',
        loadHow: '아침 첫발이나 코트 후 발바닥·뒤꿈치가 찌릿하면 그날은 점프 스매시와 깊은 전위 런지 횟수를 절반으로 줄이고 통증 3/10을 넘지 않게 뛰세요. 착지는 발바닥 전체로 소리를 죽여 내려앉고, 얇고 딱딱한 신발은 피하세요.',
        sfe: '단족근(Short Foot) — 앉아서 발 아치 들기 5초 × 8회 × 2세트',
        detailSfe: '단족근(Short Foot) — 앉아서 발 아치 들기 5초 × 10회 × 2세트 + 발가락 벌리기 10회',
        sfeHow: '의자에 앉아 발을 바닥에 둔 채 발가락을 구부리지 말고 발바닥 아치를 살짝 들어 올립니다. 엄지발가락 뿌리로 바닥을 가볍게 누르며 5초 버티고 천천히 놓으세요. 양발 번갈아 하고, 우세 다리와 비우세 다리 횟수를 같게 맞춥니다.',
        calf: '카프레이즈 — 양발 10회 × 2세트',
        detailCalf: '발가락 들기 카프레이즈 — 양발 10회 × 3세트',
        calfHow: '벽을 잡고 발뒤꿈치를 천천히 들어 올렸다가 3초에 걸쳐 내립니다. 발가락은 바닥에 가볍게 두고 아치가 무너지지 않게 세우세요. 통증이 3/10을 넘으면 멈춥니다.',
        massage: '마사지볼 이완 & 종아리·발바닥 스트레칭 — 각 30초 × 2회',
        detailMassage: '마사지볼 이완 & 종아리·발바닥 스트레칭 — 발바닥 30초 × 2회 + 종아리 2세트',
        massageHow: '마사지볼을 발바닥에 두고 체중을 실어 앞뒤로 천천히 굴리며 30초 풉니다. 벽에 손을 대고 뒤꿈치를 바닥에 붙인 채 종아리를 30초 늘리고, 발가락을 위로 젖혀 발바닥을 30초 늘리세요. 통증 3/10 이하로만 하고, 2주 이상 아침 첫발 통증이 이어지거나 보행 파행·심한 부종이 있으면 정형외과 진료를 먼저 받으세요.',
        cue: '초심~D조는 앉아서 단족근 5초 × 8회 × 2세트, 마사지볼 30초 → 카프레이즈 10회 × 2세트부터 — 발가락은 구부리지 말고 아치만 들어 올리세요.'
      },
      mid: {
        label: 'C~B조',
        load: '부하 조절 — 점프 스매시·깊은 런지 줄이기, 스플릿 스텝은 낮게',
        detailLoad: '부하 조절 — 점프 스매시·깊은 런지 줄이기, 착지 충격은 앞꿈치→발바닥 분산',
        loadHow: '아침 첫발이나 코트 후 발바닥·뒤꿈치가 찌릿하면 점프 스매시와 깊은 전위 런지 개수를 줄이고, 스플릿 스텝은 낮고 가볍게 밟으세요. 통증 3/10을 넘지 않는 범위에서만 뛰고, 쿠션 인솔이나 두꺼운 양말로 충격을 나눠 보세요.',
        sfe: '단족근(Short Foot) — 서서 발 아치 들기 8초 × 10회 × 3세트',
        detailSfe: '단족근(Short Foot) — 서서 발 아치 들기 8초 × 12회 × 3세트 + 한 발 단족근 5초 × 8회',
        sfeHow: '서서 무릎을 살짝 굽힌 채 발가락을 구부리지 말고 발바닥 아치를 들어 올려 8초 버팁니다. 엄지발가락 뿌리로 바닥을 누르는 느낌으로 10회 × 3세트, 우세·비우세 다리를 같은 횟수로 하세요. 발 아치가 서서 버티면 한 발 단족근으로 올립니다.',
        calf: '발가락 들기 카프레이즈 — 한 발씩 12회 × 3세트',
        detailCalf: '발가락 들기 카프레이즈 — 한 발씩 12회 × 3세트 + 내려오기 3초',
        calfHow: '벽을 잡고 한 발로 선 뒤 발가락을 살짝 들어 아치를 세운 상태에서 발뒤꿈치를 천천히 올렸다가 3초에 걸쳐 내립니다. 좌우 12회 × 3세트, 내려올 때 천천히 내려와 종아리와 발바닥을 함께 씁니다.',
        massage: '마사지볼 이완 & 종아리·발바닥 스트레칭 — 발바닥 30초 × 2회 + 종아리 30초 × 좌우 2세트',
        detailMassage: '마사지볼 이완 & 종아리·발바닥 스트레칭 — 발바닥 45초 × 2회 + 종아리·발바닥 각 30초 × 좌우 2세트',
        massageHow: '마사지볼로 발바닥 아치와 뒤꿈치 앞쪽을 30초씩 천천히 굴리며 풉니다. 벽에 손을 대고 뒷다리 뒤꿈치를 바닥에 붙인 채 종아리를 30초, 발가락을 위로 젖혀 발바닥을 30초 좌우 2세트씩 늘리세요. 통증 3/10 이하로만 하고, 2주 이상 아침 첫발 통증이 이어지거나 보행 파행·심한 부종이 있으면 정형외과 진료를 먼저 받으세요.',
        cue: 'C~B조는 서서 단족근 8초 × 12회 × 3세트, 발가락 들기 카프레이즈 12회 × 3세트, 발바닥 마사지볼 45초로 올리세요.'
      },
      high: {
        label: 'A조~자강·선수부',
        load: '부하 조절 — 점프 스매시·깊은 런지 개수 조절, 착지 충격 분산',
        detailLoad: '부하 조절 — 점프 스매시·깊은 런지 개수 조절, 착지는 앞꿈치→발바닥→뒤꿈치 순서로',
        loadHow: '아침 첫발이나 코트 후 발바닥·뒤꿈치가 찌릿하면 점프 스매시와 깊은 전위 런지 개수를 조절하고, 착지는 앞꿈치→발바닥→뒤꿈치 순서로 충격을 나눠 받으세요. 통증 3/10을 넘지 않는 범위에서만 뛰고, 연속 스플릿 스텝은 낮고 짧게 가져갑니다.',
        sfe: '단족근(Short Foot) — 한 발 서서 아치 들기 10초 × 12회 × 3세트',
        detailSfe: '단족근(Short Foot) — 한 발 서서 아치 들기 10초 × 12회 × 3세트 + 발가락 벌리기 밴드 12회 × 3세트',
        sfeHow: '한 발로 서서 무릎을 살짝 굽히고 발가락을 구부리지 말고 아치를 들어 올려 10초 버팁니다. 우세·비우세 다리 횟수를 똑같이 하고, 밴드가 있으면 발가락을 벌리는 저항 운동을 더하세요. 아치가 무너지지 않고 버티는지 거울이나 영상으로 확인합니다.',
        calf: '발가락 들기 카프레이즈 — 한 발씩 15회 × 3세트 + 내려오기 4초',
        detailCalf: '발가락 들기 카프레이즈 — 한 발씩 15회 × 3세트 + 4초 내려오기 3세트',
        calfHow: '한 발로 서서 발가락을 들어 아치를 세운 상태에서 발뒤꿈치를 들어 올렸다가 4초에 걸쳐 천천히 내립니다. 좌우 15회 × 3세트로 올리고, 내려오는 구간을 천천히 버티며 종아리와 발바닥 내재근을 함께 씁니다.',
        massage: '마사지볼 이완 & 종아리·발바닥 스트레칭 — 발바닥 45초 × 3회 + 종아리·발바닥 각 30초 × 좌우 2세트',
        detailMassage: '마사지볼 이완 & 종아리·발바닥 스트레칭 — 발바닥 45초 × 3회 + 종아리·발바닥 각 45초 × 좌우 3세트',
        massageHow: '마사지볼로 발바닥 아치와 뒤꿈치 앞쪽을 45초씩 굴리며 풉니다. 벽에 손을 대고 종아리와 발바닥을 좌우 30초 × 2세트씩 늘리고, 웜업·쿨다운 모두에 넣으세요. 통증 3/10 이하로만 하고, 2주 이상 아침 첫발 통증이 이어지거나 보행 파행·심한 부종이 있으면 정형외과 진료를 먼저 받으세요.',
        cue: 'A조~자강·선수부는 한 발 단족근 10초 × 12회 × 3세트, 발가락 들기 카프레이즈 15회 × 3세트(4초 내려오기), 발바닥 마사지볼 45초 × 3회까지 올리세요.'
      }
    },
    lightSteps: [
      { name: '오늘은 점프 스매시·깊은 런지·연속 스플릿 스텝 빼기',
        how: '컨디션이 4 이하인 날은 점프 스매시, 깊은 전위 런지, 연속 스플릿 스텝을 빼고 다음 훈련으로 미룹니다.' },
      { name: '마사지볼 이완 — 발바닥 30초 × 2회, 통증 3/10 이하',
        how: '마사지볼을 발바닥에 두고 체중을 실어 천천히 굴리며 30초씩 2회 풉니다. 통증이 3/10을 넘으면 멈추세요.' },
      { name: '가벼운 단족근(Short Foot) — 앉아서 발 아치 들기 5초 × 8회 × 2세트 (강도 60%)',
        how: '의자에 앉아 발가락을 구부리지 말고 발바닥 아치를 살짝 들어 올려 5초 버티기만 8회 × 2세트. 강도 60%로 가볍게 하고 통증이 3/10을 넘으면 멈추세요.' },
      { name: '종아리·발바닥 스트레칭 20초 × 좌우 2회',
        how: '벽에 손을 대고 종아리와 발바닥을 20초 × 좌우 2회 부드럽게 늘립니다. 통증이 3/10을 넘거나 붓기·보행 파행이 있으면 멈추고 진료를 먼저 받으세요.' }
    ],
    painSteps: [
      { name: '오늘은 점프 스매시·깊은 런지·연속 스플릿 스텝 제외',
        how: '발바닥·뒤꿈치가 아프거나 찌릿한 날은 점프 스매시, 깊은 전위 런지, 연속 스플릿 스텝을 빼세요. 통증이 있는 동작은 참지 말고 멈춥니다.' },
      { name: '마사지볼 이완 — 발바닥 30초 × 2회, 통증 3/10 이하',
        how: '마사지볼을 발바닥에 두고 체중을 실어 천천히 굴리며 30초씩 2회 풉니다. 통증이 3/10을 넘으면 그 자리에서 멈추세요.' },
      { name: '가벼운 단족근(Short Foot) — 앉아서 발 아치 들기 5초 × 8회 × 2세트',
        how: '의자에 앉아 발가락을 구부리지 말고 발바닥 아치를 살짝 들어 올려 5초 버티기 8회 × 2세트. 통증이 3/10을 넘으면 멈추세요.' },
      { name: '종아리·발바닥 스트레칭 · 통증 3/10 넘으면 중단',
        how: '종아리와 발바닥 스트레칭을 20초 × 좌우 2회 부드럽게 합니다. 통증이 3/10을 넘거나 붓기·보행 파행이 있거나 2주 이상 아침 첫발 통증이 이어지면 훈련을 멈추고 정형외과 진료를 먼저 받으세요.' }
    ],
    acuteSteps: [
      { name: '오늘 훈련 즉시 중단 — 점프·런지·스플릿 스텝 모두 쉬기',
        how: '발바닥·뒤꿈치가 욱신거리거나 붓고, 디디기 힘들 정도로 아프면 오늘은 라켓을 잡지 않습니다. 아픈 발로 버티거나 억지로 걸으려 하지 마세요.' },
      { name: '가볍게 냉찜질 — 10분 안팎, 수건에 싸서 발바닥·뒤꿈치에',
        how: '얼음주머니를 수건에 싸서 발바닥·뒤꿈치에 10분 정도 올립니다. 세게 주무르거나 뜨겁게 하지 마세요.' },
      { name: '붓기가 있으면 발을 심장보다 높게 올려 쉬기',
        how: '누워서 발을 베개 위에 올려 심장보다 높게 두고 쉽니다. 발가락은 통증 없는 범위에서만 가볍게 움직이세요.' },
      { name: '정형외과 진료 — 2주 이상 아침 첫발 통증 지속·보행 파행·심한 부종이면 확인',
        how: '2주 이상 아침 첫발 통증이 이어지거나 보행 파행·심한 부종·디딜 수 없을 정도의 통증이 있으면 정형외과에서 족저근막을 확인받으세요. 통증이 3/10 이하로 내려오면 4주 단족근·아치 1단계부터 다시 시작합니다.' }
    ]
  };
  var PLANTAR_FASCIA_LOAD_STATS = {
    minutes: PLANTAR_FASCIA_LOAD.minutes,
    detailMinutes: PLANTAR_FASCIA_LOAD.detailMinutes,
    painMinutes: PLANTAR_FASCIA_LOAD.painMinutes,
    lightMinutes: PLANTAR_FASCIA_LOAD.lightMinutes,
    painSafeMax: PLANTAR_FASCIA_LOAD.painSafeMax,
    condGuardMax: PLANTAR_FASCIA_LOAD.condGuardMax,
    guardSpeedPct: PLANTAR_FASCIA_LOAD.guardSpeedPct,
    redFlagWeeks: PLANTAR_FASCIA_LOAD.redFlagWeeks,
    rehabWeeks: PLANTAR_FASCIA_LOAD.rehabWeeks,
    priorRctMonths: 3, ffiGain: 29, rctWeeks: 4, n: 33, pThreshold: 0.001,
    steps: 4, detailSteps: 4, painSteps: 4, lightSteps: 4, acuteSteps: 4,
    tiers: 3, doiCount: 4, pmidCount: 3
  };
  PLANTAR_FASCIA_LOAD.source = 'Huffer, Hing, Newton & Clair, Physical Therapy in Sport 2016 ' +
    '(DOI: 10.1016/j.ptsp.2016.08.008, PMID: 27692740) · ' +
    'Lynn, Padilla & Tsang, Journal of Sport Rehabilitation 2012 ' +
    '(DOI: 10.1123/jsr.21.4.327, PMID: 22715143) · ' +
    'Mulligan & Cook, Manual Therapy 2013 (DOI: 10.1016/j.math.2013.02.007, PMID: 23632367) · ' +
    'Xu, Hertel, Kuenze, Jaffri, Soland & Saliba, Medicine & Science in Sports & Exercise 2025 ' +
    '(DOI: 10.1249/01.mss.0001161220.26940.27)';
  PLANTAR_FASCIA_LOAD.sourceShort = '참고 논문 · Huffer 2016 Phys Ther Sport (단족근 운동·발뒤꿈치 들기 변형 → 내재근 강화·3개월 발 기능 지수 29점 개선) · ' +
    'Lynn 2012 J Sport Rehabil (4주 무작위 대조시험: 단족근 운동이 타월 컬보다 동적 균형 개선·우세/비우세 다리 불균형 주의) · ' +
    'Mulligan & Cook 2013 Man Ther (내측 세로 아치 형태·동적 기능 개선) · ' +
    'Xu 2025 MSSE (족저근막병증 8주 재활 n=33: 마사지볼 이완·발가락 들기 카프레이즈·종아리/발바닥 스트레칭 → 내재근 근력 향상)';

  /* 급수 → 발바닥·족저근막 단계 (low 초심~D조 / mid C~B조 / high A조~자강·선수부) */
  function plantarFasciaTierOf(level) {
    var tier = GRADE_TIER[gradeOf(level)];
    if (tier == null || tier < 0) return 'mid';
    if (tier <= 1) return 'low';
    if (tier <= 3) return 'mid';
    return 'high';
  }

  /* plantarFasciaGuide(entry, profile)
   *   entry: { weakness, todayWeak, note, plan, done, cond, intensity, pain, todayPains }
   *   → { on, level:'acute'|'pain'|'detail'|'prevent', title, label, minutes, tier, tierLabel, guarded,
   *       perWeekLabel, why[], steps[], cue[], reason, advice, brief, short, line, guardLine, rehabLine,
   *       note, source, sourceShort, stats }
   * 일반 상태는 4단계 예방 루틴(prevent).
   * 발바닥·족저·족저근막·아치·뒤꿈치·아침 첫발·아침 첫 걸음 키워드가 있으면 상세 루틴(detail).
   * 오늘 발바닥 통증이나 메모의 통증·뻐근·찌릿은 pain(guarded): 점프 스매시·깊은 런지·연속 스플릿 스텝 제외.
   * 욱신거림·붓기·보행 파행·디딜 수 없음은 acute(guarded): 오늘 훈련 중단·냉찜질·정형외과 진료.
   * 컨디션 4 이하도 점프 스매시·깊은 런지·연속 스플릿 스텝을 빼고 가벼운 단족근·스트레칭(강도 60%)으로 전환(guarded).
   * 2주 이상 아침 첫발 통증 지속·보행 파행·심한 부종은 정형외과 진료 권장(redFlag). */
  function plantarFasciaGuide(entry, profile) {
    entry = entry || {};
    var prof = guideProfileOf(profile);
    var tier = plantarFasciaTierOf(prof.level);
    var t = PLANTAR_FASCIA_LOAD.tiers[tier];
    var weak = (entry.weakness || entry.weakSkills || []).filter(Boolean).map(String);
    var done = (entry.done || []).filter(Boolean).map(String);
    var noteText = String(entry.note != null ? entry.note : (entry.text || ''));
    var planText = String(entry.plan != null ? entry.plan
      : (entry.trainingPlan != null ? entry.trainingPlan : (entry.trainPlan || '')));
    var pains = (entry.pain || []).filter(Boolean).map(String);
    var todayPains = (entry.todayPains || entry.pain || []).filter(Boolean).map(String);
    var painAll = U.uniq(pains.concat(todayPains));
    var cond = entry.cond == null || entry.cond === '' ? null : Number(entry.cond);

    function wordIn(text, list) {
      var low = String(text).toLowerCase();
      for (var x = 0; x < list.length; x++) {
        if (low.indexOf(String(list[x]).toLowerCase()) >= 0) return list[x];
      }
      return '';
    }
    function areaIn(list) {
      for (var x = 0; x < list.length; x++) {
        if (PLANTAR_FASCIA_LOAD.painAreas.indexOf(String(list[x])) >= 0) return String(list[x]);
      }
      return '';
    }
    var todayPlantar = areaIn(todayPains);
    var pastPlantar = areaIn(painAll);
    var noteWord = wordIn(noteText, PLANTAR_FASCIA_LOAD.words);
    var plantarNote = wordIn(noteText, ['발바닥', '족저근막', '족저', '아치', '뒤꿈치', '아침 첫발', '아침 첫 걸음', '아침 첫걸음', '발가락', '내재근', '단족근', '발뒤꿈치']);
    var weakWord = '';
    for (var i = 0; i < weak.length && !weakWord; i++) {
      var ww = wordIn(weak[i], PLANTAR_FASCIA_LOAD.words);
      if (ww) weakWord = weak[i];
    }
    var doneWord = '';
    for (var d = 0; d < done.length && !doneWord; d++) {
      var dd = wordIn(done[d], PLANTAR_FASCIA_LOAD.words);
      if (dd) doneWord = done[d];
    }
    var planWord = wordIn(planText, PLANTAR_FASCIA_LOAD.words);
    var acuteWord = wordIn(noteText, PLANTAR_FASCIA_LOAD.acuteWords);
    var painWord = wordIn(noteText, PLANTAR_FASCIA_LOAD.painWords);
    var redWord = wordIn(noteText, PLANTAR_FASCIA_LOAD.redFlagWords);

    var context = !!todayPlantar || !!pastPlantar || !!noteWord || !!weakWord || !!doneWord || !!planWord;
    var acute = !!acuteWord && (!!plantarNote || !!todayPlantar || !!pastPlantar || !!noteWord);
    var painNow = !acute && (!!todayPlantar || (!!context && !!painWord));
    var detail = !acute && !painNow && (!!pastPlantar || !!plantarNote || !!noteWord || !!weakWord || !!doneWord || !!planWord);
    var redFlag = (!!redWord && context) || acute;
    var lowCond = cond != null && cond <= PLANTAR_FASCIA_LOAD.condGuardMax;
    var level = acute ? 'acute' : (painNow ? 'pain' : (detail ? 'detail' : 'prevent'));
    var guarded = acute || painNow || lowCond;
    var minutes = acute ? 0
      : (painNow || lowCond) ? PLANTAR_FASCIA_LOAD.painMinutes
        : (detail ? PLANTAR_FASCIA_LOAD.detailMinutes : PLANTAR_FASCIA_LOAD.minutes);

    var why = [];
    if (todayPlantar) why.push('오늘 ' + todayPlantar + ' 통증');
    else if (pastPlantar) why.push('최근 일지 ' + pastPlantar + ' 통증');
    if (noteWord && (acuteWord || painWord)) why.push('메모 ‘' + noteWord + '’');
    else if (plantarNote) why.push('메모 ‘' + plantarNote + '’');
    else if (noteWord) why.push('메모 ‘' + noteWord + '’');
    if (acuteWord && why.indexOf('메모 ‘' + (noteWord || acuteWord) + '’') < 0) why.push('메모 ‘' + acuteWord + '’');
    if (redWord && context && why.indexOf('메모 ‘' + redWord + '’') < 0) why.push('메모 ‘' + redWord + '’');
    if (weakWord) why.push('약점 ' + weakWord);
    if (doneWord) why.push('완료훈련 ' + doneWord);
    if (planWord) why.push('훈련계획 ‘' + planWord + '’');
    if (lowCond) why.push('컨디션 ' + cond);

    var redSentence = '2주 이상 아침 첫발 통증이 이어지거나 보행 파행·심한 부종이 있으면 정형외과에서 확인받으세요.';
    var line = '족저근막을 주제로 한 체계적 문헌고찰에서는 단족근 운동과 발뒤꿈치 들기 변형이 발 안쪽 내재근을 강화했고, ' +
      '선행 무작위 대조시험에서는 3개월 뒤 발 기능 지수가 29점 개선되었습니다. ' +
      '4주 무작위 대조시험에서는 단족근 운동이 타월 컬보다 동적 균형의 안쪽·바깥쪽 흔들림 개선에 효과적이었고, 내측 세로 아치의 형태와 동적 기능도 좋아졌습니다. ' +
      '족저근막병증 8주 재활 무작위 대조시험(n=33)에서는 마사지볼 이완, 발가락 들기 카프레이즈, 종아리·발바닥 스트레칭으로 내재근 근력이 유의하게 향상되었습니다.';
    var cue = [
      '① 아침 첫발이나 코트 후 발바닥·뒤꿈치가 찌릿하면 그날은 점프 스매시·깊은 런지·연속 스플릿 스텝 횟수를 줄이고 통증 3/10 이하에서만 뛰세요.',
      '② 단족근(Short Foot) — 발가락을 구부리지 말고 발바닥 아치를 들어 올려 엄지발가락 뿌리로 바닥을 가볍게 누르며 버티세요.',
      '③ 4주 무작위 대조시험에서 단족근 운동이 타월 컬보다 동적 균형(안쪽·바깥쪽 흔들림) 개선에 효과적이었고, 우세/비우세 다리 불균형을 함께 봐야 합니다.',
      '④ 마사지볼로 발바닥을 풀고, 발가락 들기 카프레이즈와 종아리·발바닥 스트레칭을 웜업·쿨다운에 넣으세요.',
      '⑤ ' + redSentence,
      '⑥ ' + t.cue
    ];
    if (guarded && !acute) {
      var cueWord = noteWord || painWord;
      var cueLead = painNow
        ? (todayPlantar ? '오늘 ' + todayPlantar + ' 통증이 있어' : '메모의 ‘' + cueWord + '’' + withJosa(cueWord, '이', '가') + ' 있어')
        : '컨디션 ' + cond + '이라';
      cue.push('오늘은 ' + cueLead + ' 점프 스매시·깊은 런지·연속 스플릿 스텝은 빼고 가벼운 단족근·마사지볼·스트레칭으로 강도를 ' +
        PLANTAR_FASCIA_LOAD.guardSpeedPct + '%로 낮춥니다. 통증이 ' + PLANTAR_FASCIA_LOAD.painSafeMax + '/10을 넘으면 그 자리에서 멈추세요.');
    }

    if (acute) {
      var aSteps = PLANTAR_FASCIA_LOAD.acuteSteps.map(function (s) { return { name: s.name, how: s.how }; });
      var aTrigger = todayPlantar ? '오늘 ' + withJosa(todayPlantar, '을', '를') + ' 아픈 부위로 남겼어요.'
        : '메모에 ‘' + (acuteWord || noteWord) + '’라고 적었어요.';
      return {
        on: true,
        level: level,
        title: PLANTAR_FASCIA_LOAD.title,
        label: '급성 — 오늘 훈련 중단 · 정형외과 진료',
        minutes: 0,
        tier: tier,
        tierLabel: t.label,
        guarded: true,
        perWeekLabel: PLANTAR_FASCIA_LOAD.perWeekLabel,
        why: why,
        steps: aSteps,
        cue: cue,
        reason: aTrigger + ' 발바닥 욱신거림·붓기·보행 파행·디딜 수 없음은 훈련보다 보호가 먼저예요. 오늘은 라켓을 쉬고 냉찜질과 정형외과 진료를 먼저 하세요.',
        advice: '오늘은 훈련 중단 — 발바닥 욱신거림·붓기·보행 파행이 있으면 정형외과 진료 먼저.',
        brief: '족저근막 급성 — 오늘 훈련 중단, 냉찜질·정형외과 진료.',
        short: '족저근막 급성 — 오늘 훈련 중단, 냉찜질·정형외과 진료.',
        line: line,
        guardLine: (todayPlantar ? '오늘 ' + todayPlantar + ' 통증이 있어'
          : '메모 ‘' + (acuteWord || noteWord) + '’' + withJosa(acuteWord || noteWord, '이', '가') + ' 있어') +
          ' 오늘은 점프·런지·스플릿 스텝을 즉시 중단합니다. ' + PAIN_RULE.stop + ' ' + redSentence,
        rehabLine: '족저근막 급성 — 오늘 훈련 중단, 냉찜질·정형외과 진료.',
        note: '욱신거림이나 붓기가 있으면 억지로 스트레칭하거나 주무르지 마세요. 가벼운 통증만 있고 ' +
          PLANTAR_FASCIA_LOAD.painSafeMax + '/10 이하로 내려오면 4주 단족근·아치 1단계부터 다시 시작합니다.',
        source: PLANTAR_FASCIA_LOAD.source,
        sourceShort: PLANTAR_FASCIA_LOAD.sourceShort,
        stats: PLANTAR_FASCIA_LOAD_STATS
      };
    }

    if (painNow) {
      var pSteps = PLANTAR_FASCIA_LOAD.painSteps.map(function (s) { return { name: s.name, how: s.how }; });
      var pNoteBase = '메모에 ‘' + (noteWord || painWord) + '’';
      var pTrigger = todayPlantar ? '오늘 ' + withJosa(todayPlantar, '을', '를') + ' 아픈 부위로 남겼어요.'
        : withJosa(pNoteBase, '이', '가') + ' 적혀 있어요.';
      return {
        on: true,
        level: level,
        title: PLANTAR_FASCIA_LOAD.title,
        label: '통증 — 가벼운 단족근·마사지볼 · 약 ' + PLANTAR_FASCIA_LOAD.painMinutes + '분',
        minutes: PLANTAR_FASCIA_LOAD.painMinutes,
        tier: tier,
        tierLabel: t.label,
        guarded: true,
        perWeekLabel: PLANTAR_FASCIA_LOAD.perWeekLabel,
        why: why,
        steps: pSteps,
        cue: cue,
        reason: pTrigger + ' 발바닥·뒤꿈치 통증·찌릿함이 있을 때는 점프 스매시·깊은 런지·연속 스플릿 스텝을 피하고, 통증 없는 범위의 가벼운 단족근·마사지볼·종아리/발바닥 스트레칭으로 지켜 주는 게 먼저예요.',
        advice: '오늘은 점프 스매시·깊은 런지·연속 스플릿 스텝 제외 — 통증 3/10 이하 마사지볼 30초 + 앉아서 단족근 5초 × 8회 × 2세트 + 종아리·발바닥 스트레칭.',
        brief: '족저근막 통증 — 점프 스매시·깊은 런지·연속 스플릿 스텝 제외, 마사지볼 + 가벼운 단족근·스트레칭 · 약 ' + PLANTAR_FASCIA_LOAD.painMinutes + '분.',
        short: '족저근막 통증 — 점프 스매시·깊은 런지·연속 스플릿 스텝 제외, 마사지볼 + 가벼운 단족근·스트레칭.',
        line: line,
        guardLine: (todayPlantar ? '오늘 ' + todayPlantar + ' 통증으로'
          : '메모의 ‘' + (noteWord || painWord) + '’' + withJosa(noteWord || painWord, '으로', '로')) +
          ' 오늘은 점프 스매시·깊은 런지·연속 스플릿 스텝을 제외하고 마사지볼·가벼운 단족근·스트레칭만 합니다. ' + PAIN_RULE.stop +
          ' 통증이 3/10을 넘으면 그 자리에서 멈추세요. ' + (redFlag ? redSentence : ''),
        rehabLine: '족저근막 통증 — 오늘은 점프 스매시·깊은 런지·연속 스플릿 스텝 제외, 마사지볼·가벼운 단족근만.',
        note: '통증이 있는 날은 무게를 욕심내지 말고 통증 3/10 이하에서만 하세요. ' +
          '통증이 3/10을 넘거나 붓기·보행 파행이 있으면 훈련을 멈추고 진료를 먼저 받으세요. ' + redSentence,
        source: PLANTAR_FASCIA_LOAD.source,
        sourceShort: PLANTAR_FASCIA_LOAD.sourceShort,
        stats: PLANTAR_FASCIA_LOAD_STATS
      };
    }

    var light = lowCond;
    var steps;
    if (light) {
      steps = PLANTAR_FASCIA_LOAD.lightSteps.map(function (s) { return { name: s.name, how: s.how }; });
    } else {
      steps = [
        { name: detail ? t.detailLoad : t.load, how: t.loadHow },
        { name: detail ? t.detailSfe : t.sfe, how: t.sfeHow },
        { name: detail ? t.detailCalf : t.calf, how: t.calfHow },
        { name: detail ? t.detailMassage : t.massage, how: t.massageHow }
      ];
    }
    var trigger2 = weakWord ? '오늘 약점으로 ‘' + weakWord + '’를 골랐어요.'
      : plantarNote ? '오늘 메모에 ‘' + plantarNote + '’라고 적었어요.'
        : noteWord ? '오늘 메모에 ‘' + noteWord + '’라고 적었어요.'
          : pastPlantar ? '최근 일지에서 ' + withJosa(pastPlantar, '을', '를') + ' 아픈 부위로 남겼어요.'
            : doneWord ? '오늘 완료훈련에 ‘' + doneWord + '’를 넣었어요.'
              : planWord ? '오늘 훈련계획에 ‘' + planWord + '’가 들어 있어요.'
                : '오늘은 발바닥 메모가 없어요.';
    var reason = trigger2 + (light
      ? ' 컨디션이 ' + PLANTAR_FASCIA_LOAD.condGuardMax + ' 이하라 점프 스매시·깊은 런지·연속 스플릿 스텝을 빼고 가벼운 단족근·스트레칭으로 강도를 ' + PLANTAR_FASCIA_LOAD.guardSpeedPct + '%로 낮춥니다.'
      : detail ? ' 발바닥·족저근막 키워드가 있어 4단계 상세 루틴으로 — 부하 조절, 단족근(Short Foot)·발가락 들기, 카프레이즈, 마사지볼·종아리/발바닥 스트레칭을 지킵니다.'
        : ' 단족근 운동과 마사지볼·카프레이즈·스트레칭이 발 안쪽 내재근을 강화하고 발 기능을 개선했어요. 4단계 예방 루틴으로 발바닥·아치를 미리 지켜 두세요.');
    var advice = light
      ? '오늘은 컨디션 ' + cond + '이라 점프 스매시·깊은 런지·연속 스플릿 스텝은 빼고 마사지볼 30초 + 앉아서 단족근 5초 × 8회 × 2세트·스트레칭만 — 통증 3/10 넘으면 멈추기.'
      : detail ? '상세 루틴 4단계 — ' + t.detailSfe + '부터. 마사지볼·카프레이즈·종아리/발바닥 스트레칭.'
        : '4단계 예방 — ' + t.sfe + '부터. 부하 조절·카프레이즈·마사지볼·스트레칭.';
    var brief = light
      ? '족저근막 가드 — 컨디션 ' + cond + ' · 점프 스매시·깊은 런지 제외, 가벼운 단족근·스트레칭.'
      : detail ? '족저근막 상세 — ' + t.detailSfe + ' · 마사지볼·카프레이즈·스트레칭.'
        : '족저근막 예방 — 4단계 · 부하 조절·단족근·카프레이즈·마사지볼·스트레칭.';
    var label = light ? '가드 · 가벼운 단족근·스트레칭 · 약 ' + PLANTAR_FASCIA_LOAD.lightMinutes + '분'
      : detail ? '상세 안내 · 약 ' + PLANTAR_FASCIA_LOAD.detailMinutes + '분' : PLANTAR_FASCIA_LOAD.label;
    var guardLine = light
      ? '오늘은 컨디션 ' + cond + '이라 점프 스매시·깊은 런지·연속 스플릿 스텝을 빼고 가벼운 단족근·스트레칭으로 강도를 ' +
        PLANTAR_FASCIA_LOAD.guardSpeedPct + '%로 낮춥니다. 통증이 ' +
        PLANTAR_FASCIA_LOAD.painSafeMax + '/10을 넘으면 그 자리에서 멈추세요.'
      : '';
    var extraCue = redFlag && !guarded ? ' ' + redSentence : '';

    return {
      on: true,
      level: level,
      title: PLANTAR_FASCIA_LOAD.title,
      label: label,
      minutes: minutes,
      tier: tier,
      tierLabel: t.label,
      guarded: guarded,
      perWeekLabel: PLANTAR_FASCIA_LOAD.perWeekLabel,
      why: why,
      steps: steps,
      cue: cue,
      reason: reason + extraCue,
      advice: advice,
      brief: brief,
      short: brief,
      line: line,
      guardLine: guardLine,
      rehabLine: light ? '족저근막 — 오늘은 강도 낮춰 가벼운 단족근·마사지볼·스트레칭만.'
        : detail ? '족저근막 상세 — ' + steps[0].name + '부터 · 단족근·카프레이즈·마사지볼·스트레칭.'
          : '족저근막 예방 — 4주 단족근·아치 → 4주 카프레이즈·스트레칭 · 부하 조절·마사지볼.',
      note: '논문들은 주로 족저근막병증 환자나 일반 성인을 대상으로 한 연구라 배드민턴 선수에게 그대로 적용되지는 않아요. ' +
        '4주 단족근·아치 → 4주 카프레이즈·스트레칭 순서로, 통증 3/10 이하에서 진행하고 통증이 ' + PLANTAR_FASCIA_LOAD.painSafeMax +
        '/10을 넘거나 붓기·보행 파행이 있으면 훈련을 멈추고 진료를 먼저 받으세요. ' + redSentence,
      source: PLANTAR_FASCIA_LOAD.source,
      sourceShort: PLANTAR_FASCIA_LOAD.sourceShort,
      stats: PLANTAR_FASCIA_LOAD_STATS
    };
  }

  /* ---------- 복식 로테이션 전환 · 공수 전환 & 전·후위 포지셔닝 — 급수 3단계 × 단식/복식 (bm-v1.228.0) ----------
   * [XIE22] Xie, Xie, Xia & Zhao (2022), Hindawi (Scientific Programming 2022:6422442)
   *   (DOI: 10.1155/2022/6422442) — BWF 슈퍼시리즈 결승 10경기 속도 파라미터 기반 최적 포지션 모델:
   *   공격 구역은 전위(네트)·후위(공격), 수비 구역은 좌·우 수비, 공수 전환 때 직선 이동 경로로 이동 거리를 최소화.
   * [KUS24] Kusnaedi, Apriantono, Bahri, Syafriani, Juniarsyah & Latief (2024), JPJO
   *   (DOI: 10.17509/jpjo.v9i2.71968) — 남자 복식 전·후위 포지션별 생리 반응·경기 특성.
   * [JHA26] Jhang et al. (2026), DShuttleNet (arXiv:2610.14016 · DOI: 10.48550/arxiv.2610.14016) —
   *   BWF 월드투어 데이터셋: 팀원 상대각(TRA)이 공격 전후진 54~90° · 수비 좌우 0~18°,
   *   수직 샷 각도(VSA)는 하향 샷→공격 대형 / 상향 샷→수비 리셋.
   * [LEI21] Lei & Yu (2021), Journal of Physics: Conference Series 1744 032248
   *   (DOI: 10.1088/1742-6596/1744/3/032248) — 남자 복식 서브·리시브 전술 코딩:
   *   숏 서브 중심 + 기습 롱 서브 혼합으로 단조로움 방지.
   * 분기: 약점·메모·훈련계획 키워드(복식·로테이션·사이드바이사이드·전위·후위·파트너·전후진·공수 전환)가 있으면
   *   weak/note/plan, 없어도 base 단계 기본 접힘 카드. 급수 3단계(초심·D조 / C조·B조 / A조~자강·선수부) × 단식/복식.
   * 가드: 컨디션 4 이하 또는 무릎·발목·아킬레스건·발바닥·허리 통증이면 깊은 스플릿 스텝·큰 이동을 줄이고
   *   제자리 대형 확인만(강도 60%, guarded).
   * 같은 입력이면 항상 같은 결과(순수 함수). */
  var DOUBLES_ROTATION_SHIFT = {
    title: '복식 로테이션 · 공수 전환 & 전·후위 포지셔닝',
    minutes: { singles: 8, doubles: 10 },
    guardMinutes: { singles: 5, doubles: 6 },
    weakWords: ['복식', '로테이션', '사이드바이사이드', '전위', '후위', '파트너', '전후진', '공수 전환', '공수전환'],
    noteWords: ['복식', '로테이션', '사이드바이사이드', '전위', '후위', '파트너', '전후진', '공수 전환', '공수전환'],
    planWords: ['복식', '로테이션', '사이드바이사이드', '전위', '후위', '파트너', '전후진', '공수 전환', '공수전환'],
    doublesWords: ['복식', '혼복', '혼합', 'doubles'],
    singlesWords: ['단식', 'singles'],
    painAreas: ['무릎', '발목', '아킬레스건', '발바닥', '허리'],
    condGuardMax: 4,
    guardSpeedPct: 60,
    attackAngle: [54, 90],
    defenseAngle: [0, 18],
    tiers: {
      low: {
        label: '초심·D조',
        doubles: {
          sets: '6구 × 2세트',
          line: '초심·D조 복식은 내가 아래로 친 순간(스매시·드롭) 바로 전·후위, 상대가 띄운 순간(리프트·클리어) 바로 좌·우로 — 6구 × 2세트.',
          advice: '내려 치면 전·후위 6구 × 2세트 → 띄우면 좌·우 6구 × 2세트.',
          drills: [
            { name: '내려 치면 전·후위 — 스매시·드롭 뒤 자리 잡기', sets: '6구 × 2세트',
              how: '내가 스매시·드롭으로 아래로 보낸 순간 한 명은 네트 앞(전위), 한 명은 뒤 중앙(후위)으로 옵니다. 전위는 서비스 선 앞에 서고 후위는 코트 뒤 중앙을 맡아요. 6구 동안 몇 번 자리를 잡았는지 세어 보세요.' },
            { name: '띄우면 좌·우 — 리프트·클리어 뒤 나란히', sets: '6구 × 2세트',
              how: '리프트·클리어로 공을 높게 띄운 순간 파트너와 나란히 서서 각자 좌우 반쪽을 맡습니다. 내가 친 공이 높으면 곧바로 옆으로 벌어지세요.' }
          ]
        },
        singles: {
          sets: '6구 × 2세트',
          line: '초심·D조 단식은 아래로 친 뒤 네트 앞으로 들어갔다가, 띄운 뒤에는 중앙으로 돌아오는 앞뒤 전환부터 — 6구 × 2세트.',
          advice: '내려 치면 앞으로 6구 × 2세트 → 띄우면 중앙 복귀 6구 × 2세트.',
          drills: [
            { name: '내려 치면 앞으로 — 드롭·푸시 뒤 네트 앞', sets: '6구 × 2세트',
              how: '드롭·푸시로 아래로 보낸 뒤 네트 앞으로 들어가 다음 공을 기다리고, 상대가 받아 올리면 바로 뒤로 물러나 스매시를 준비합니다.' },
            { name: '띄우면 중앙 복귀 — 리프트·클리어 뒤', sets: '6구 × 2세트',
              how: '리프트·클리어로 띄운 순간 코트 중앙으로 돌아와 스플릿 스텝을 밟습니다. 앞뒤로 오갈 때 중앙을 지나가는 길을 익히세요.' }
          ]
        }
      },
      mid: {
        label: 'C조·B조',
        doubles: {
          sets: '10구 × 3세트',
          line: 'C조·B조 복식은 하향 샷(스매시·드롭) 직후 전·후위 공격 대형, 상향 샷(리프트·클리어) 직후 좌·우 수비 대형으로 즉시 전환하고, 전환은 직선 이동 경로로 — 10구 × 3세트.',
          advice: '공격 전환(하향 샷→전·후위) 10구 × 3세트 → 수비 전환(상향 샷→좌·우) 10구 × 3세트 → 직선 전환 10구 × 3세트.',
          drills: [
            { name: '하향 샷 → 전·후위 전환', sets: '10구 × 3세트',
              how: '스매시·드롭·푸시로 아래로 보낸 순간 한 명은 네트 앞, 한 명은 후위 중앙으로 전환합니다. 전위는 상대 코너 쪽으로 붙어 앞을 막고, 후위는 후위 공격을 준비하세요.' },
            { name: '상향 샷 → 좌·우 전환', sets: '10구 × 3세트',
              how: '리프트·클리어로 띄운 순간 파트너와 나란히 좌·우 사이드바이사이드로 벌어져 각자 반쪽을 맡습니다. 상대 스매시가 오면 내 반쪽만 받는다는 생각으로 서세요.' },
            { name: '직선 전환 — 이동 거리 줄이기', sets: '10구 × 3세트',
              how: '전·후위와 좌·우 대형을 오갈 때 옆으로 돌아가지 말고 두 대형의 경계를 직선으로 가로지릅니다. 같은 상황에서 이동 거리를 줄이는 게 핵심이에요.' }
          ]
        },
        singles: {
          sets: '8구 × 3세트',
          line: 'C조·B조 단식은 하향 샷(드롭·스매시) 뒤 네트 앞으로 들어가 다음 공을 압박하고, 상향 샷(리프트·클리어) 뒤에는 코트 중앙으로 돌아와 좌우를 커버합니다 — 8구 × 3세트.',
          advice: '내려 치면 네트 앞 압박 8구 × 3세트 → 띄우면 중앙 복귀 8구 × 3세트 → 전환 직선 이동 8구 × 3세트.',
          drills: [
            { name: '하향 샷 → 네트 앞 압박', sets: '8구 × 3세트',
              how: '드롭·스매시로 아래로 보낸 순간 네트 앞으로 들어가 상대 리시브를 압박합니다. 상대가 띄우면 곧바로 뒤로 물러나 스매시를 준비하세요.' },
            { name: '상향 샷 → 중앙 복귀 후 좌우 커버', sets: '8구 × 3세트',
              how: '리프트·클리어로 띄운 순간 코트 중앙으로 돌아와 스플릿 스텝. 상대가 좌우로 보내는 공에 한 걸음씩 반응하세요.' },
            { name: '전환 직선 이동 — 우회 줄이기', sets: '8구 × 3세트',
              how: '앞뒤 전환 때 옆으로 크게 돌지 말고 중앙을 지나는 직선으로 움직입니다. 같은 거리를 더 짧게 가는 게 목표예요.' }
          ]
        }
      },
      high: {
        label: 'A조~자강·선수부',
        doubles: {
          sets: '12구 × 3세트',
          line: 'A조~자강·선수부 복식은 공격 전환 때 팀원 상대각을 54~90°로 유지해 전·후위로 서고, 수비 전환 때는 0~18°로 좁혀 좌·우로 서며, 수직 샷 방향(하향→공격 대형 / 상향→수비 리셋)으로 전환을 미리 읽고 직선으로 움직입니다 — 12구 × 3세트.',
          advice: '공격 대형(팀원 상대각 54~90°) 12구 × 3세트 → 수비 리셋(0~18°) 12구 × 3세트 → 서브·리시브 전술 12구 × 3세트.',
          drills: [
            { name: '공격 대형 유지 — 팀원 상대각 54~90°', sets: '12구 × 3세트',
              how: '스매시·드롭로 아래로 보낸 순간 전·후위 대형을 만들고, 후위가 넓게 벌어져 전·후 상대각이 54~90° 안에 들어오게 섭니다. 전위는 네트 앞을 막고 후위는 다음 하향 샷을 준비하세요.' },
            { name: '수비 리셋 — 좌우 상대각 0~18°', sets: '12구 × 3세트',
              how: '리프트·클리어로 띄운 순간 파트너와 나란히(좌우 상대각 0~18°) 서서 각자 반쪽을 맡습니다. 상대가 아래로 치면 곧바로 전·후위로 되돌립니다.' },
            { name: '서브·리시브 전술 — 숏 서브 중심 + 기습 롱 서브', sets: '12구 × 3세트',
              how: '숏 서브로 3구 공격을 만들되 상대가 앞으로 붙으면 기습 롱 서브를 섞어 단조로움을 깨세요. 리시브에서는 높은 타점에서 직선·크로스를 고르고 4구 후위 공격으로 연결합니다.' }
          ]
        },
        singles: {
          sets: '12구 × 3세트',
          line: 'A조~자강·선수부 단식은 하향 샷 직후 전후진으로 네트 앞을 압박하고, 상향 샷 직후 수비 대형으로 리셋하며, 직선 경로와 수직 샷 방향으로 전환을 미리 읽습니다 — 12구 × 3세트.',
          advice: '내려 치면 전후진 압박 12구 × 3세트 → 띄우면 수비 리셋 12구 × 3세트 → 직선 전환·서브 전술 12구 × 3세트.',
          drills: [
            { name: '하향 샷 → 전후진 네트 압박', sets: '12구 × 3세트',
              how: '스매시·드롭·푸시로 아래로 보낸 뒤 곧바로 네트 앞으로 들어가 전위 압박을 이어 갑니다. 상대가 받아 올리면 후위로 전환해 다음 하향 샷을 준비하세요.' },
            { name: '상향 샷 → 수비 리셋 · 중앙 커버', sets: '12구 × 3세트',
              how: '리프트·클리어로 띄운 순간 중앙으로 리셋해 좌우 커버를 최소화하고, 상대 하향 샷에 곧바로 전진 압박으로 되돌립니다.' },
            { name: '서브·리시브 전술 — 숏 서브 중심 + 기습 롱 서브', sets: '12구 × 3세트',
              how: '숏 서브로 3구 공격을 만들되 상대가 앞으로 붙으면 기습 롱 서브를 섞어 단조로움을 깨세요. 리시브에서는 높은 타점에서 직선·크로스를 고르고 다음 샷으로 연결합니다.' }
          ]
        }
      }
    },
    guardDrills: {
      doubles: {
        name: '제자리 대형 확인 — 4구 × 1세트 (강도 60%)',
        sets: { low: '4구 × 1세트', mid: '4구 × 1세트', high: '6구 × 1세트' },
        how: '컨디션이 낮거나 무릎·발목·아킬레스건·발바닥·허리가 아픈 날은 깊은 스플릿 스텝과 큰 이동을 줄이고 제자리에서 전·후위 ↔ 좌·우 대형만 확인합니다. 강도 60%로 가볍게 하고, 통증이 3/10을 넘으면 그 자리에서 멈추세요.'
      },
      singles: {
        name: '제자리 대형 확인 — 4구 × 1세트 (강도 60%)',
        sets: { low: '4구 × 1세트', mid: '4구 × 1세트', high: '6구 × 1세트' },
        how: '컨디션이 낮거나 무릎·발목·아킬레스건·발바닥·허리가 아픈 날은 깊은 스플릿 스텝과 큰 이동을 줄이고 제자리에서 앞뒤 전환만 확인합니다. 강도 60%로 가볍게 하고, 통증이 3/10을 넘으면 그 자리에서 멈추세요.'
      }
    }
  };
  var DOUBLES_ROTATION_SHIFT_STATS = {
    minutesSingles: DOUBLES_ROTATION_SHIFT.minutes.singles,
    minutesDoubles: DOUBLES_ROTATION_SHIFT.minutes.doubles,
    guardMinutesSingles: DOUBLES_ROTATION_SHIFT.guardMinutes.singles,
    guardMinutesDoubles: DOUBLES_ROTATION_SHIFT.guardMinutes.doubles,
    condGuardMax: DOUBLES_ROTATION_SHIFT.condGuardMax,
    guardSpeedPct: DOUBLES_ROTATION_SHIFT.guardSpeedPct,
    traAttackMin: 54, traAttackMax: 90, traDefenseMin: 0, traDefenseMax: 18,
    finalsMatches: 10, doiCount: 4, arxivCount: 1,
    tiers: 3, disciplines: 2
  };
  DOUBLES_ROTATION_SHIFT.source = 'Xie, Xie, Xia & Zhao, Hindawi (Scientific Programming 2022:6422442) ' +
    '(DOI: 10.1155/2022/6422442) · ' +
    'Kusnaedi, Apriantono, Bahri, Syafriani, Juniarsyah & Latief, JPJO 2024 ' +
    '(DOI: 10.17509/jpjo.v9i2.71968) · ' +
    'Jhang et al., DShuttleNet 2026 (arXiv:2610.14016 · DOI: 10.48550/arxiv.2610.14016) · ' +
    'Lei & Yu, Journal of Physics: Conference Series 2021 1744 032248 ' +
    '(DOI: 10.1088/1742-6596/1744/3/032248)';
  DOUBLES_ROTATION_SHIFT.sourceShort = '참고 논문 · Xie 2022 Hindawi (BWF 슈퍼시리즈 결승 10경기: 공격 전후·수비 좌우·전환은 직선 이동) · ' +
    'Kusnaedi 2024 JPJO (남자 복식 전·후위 생리 특성) · ' +
    'Jhang 2026 DShuttleNet (팀원 상대각 공격 54~90°·수비 0~18°, 하향→공격·상향→수비) · ' +
    'Lei & Yu 2021 J Phys Conf Ser (숏 서브 중심 + 기습 롱 서브)';

  /* 급수 → 복식 로테이션 단계 (low 초심·D조 / mid C조·B조 / high A조~자강·선수부) */
  function doublesRotationTierOf(level) {
    var tier = GRADE_TIER[gradeOf(level)];
    if (tier == null || tier < 0) return 'mid';
    if (tier <= 1) return 'low';
    if (tier <= 3) return 'mid';
    return 'high';
  }

  /* 종목 문자열 → 'doubles' | 'singles' (복식 로테이션 카드는 프로필이 없거나 혼합복식이면 복식 기준) */
  function doublesRotationModeOf(discipline) {
    var s = String(discipline || '').toLowerCase();
    if (s.indexOf('단식') >= 0 || s.indexOf('single') >= 0) return 'singles';
    return 'doubles';
  }

  /* doublesRotationGuide(entry, profile)
   *   entry: { weakness, note, plan, done, cond, intensity, pain, todayPains }
   *   profile: { level, discipline } (급수 문자열 하나만 넘겨도 됨)
   *   → { on, level:'weak'|'note'|'plan'|'base', title, label, minutes, tier, tierLabel, mode,
   *       disciplineLabel, guarded, why[], cue[], drills[], reason, advice, brief, short, line, guardLine,
   *       rehabLine, note, source, sourceShort, stats }
   * 약점·메모·훈련계획에 복식·로테이션·사이드바이사이드·전위·후위·파트너·전후진·공수 전환 키워드가 있으면 weak/note/plan,
   * 없어도 base 단계 기본 접힘 카드로 열람합니다.
   * 컨디션 4 이하 또는 무릎·발목·아킬레스건·발바닥·허리 통증이면 깊은 스플릿 스텝·큰 이동을 줄이고
   * 제자리 대형 확인만 합니다(guarded, 강도 60%). */
  function doublesRotationGuide(entry, profile) {
    entry = entry || {};
    var prof = guideProfileOf(profile);
    var tier = doublesRotationTierOf(prof.level);
    var t = DOUBLES_ROTATION_SHIFT.tiers[tier];
    var weak = (entry.weakness || entry.weakSkills || []).filter(Boolean).map(String);
    var noteText = String(entry.note != null ? entry.note : (entry.text || ''));
    var planText = String(entry.plan != null ? entry.plan
      : (entry.trainingPlan != null ? entry.trainingPlan : (entry.trainPlan || '')));
    var cond = entry.cond == null || entry.cond === '' ? null : Number(entry.cond);
    var discipline = String(prof.discipline || entry.discipline || '');
    var mode = doublesRotationModeOf(discipline);
    var disciplineLabel = mode === 'doubles' ? '복식' : '단식';
    var minutes = DOUBLES_ROTATION_SHIFT.minutes[mode];
    var pains = U.uniq((entry.pain || []).concat(entry.todayPains || []).filter(Boolean));
    var todayPains = (entry.todayPains || entry.pain || []).filter(Boolean);

    function wordIn(text, list) {
      for (var x = 0; x < list.length; x++) if (String(text).indexOf(list[x]) >= 0) return list[x];
      return '';
    }
    var weakHit = '';
    for (var i = 0; i < weak.length && !weakHit; i++) {
      var ww = wordIn(weak[i], DOUBLES_ROTATION_SHIFT.weakWords);
      if (ww) weakHit = weak[i];
    }
    var word = wordIn(noteText, DOUBLES_ROTATION_SHIFT.noteWords);
    var planWord = wordIn(planText, DOUBLES_ROTATION_SHIFT.planWords);
    var level = weakHit ? 'weak' : (word ? 'note' : (planWord ? 'plan' : 'base'));

    var todayPain = '';
    DOUBLES_ROTATION_SHIFT.painAreas.forEach(function (p) { if (!todayPain && todayPains.indexOf(p) >= 0) todayPain = p; });
    var pastPain = '';
    DOUBLES_ROTATION_SHIFT.painAreas.forEach(function (p) { if (!pastPain && pains.indexOf(p) >= 0) pastPain = p; });
    var notePain = '';
    if (noteText) {
      for (var pa = 0; pa < DOUBLES_ROTATION_SHIFT.painAreas.length && !notePain; pa++) {
        var area = DOUBLES_ROTATION_SHIFT.painAreas[pa];
        var areaAt = noteText.indexOf(area);
        if (areaAt >= 0) {
          var around = noteText.slice(areaAt, areaAt + area.length + 6);
          if (/통증|아프|아파|아픈|뻐근|당김|당겨|쑤시/.test(around)) notePain = area;
        }
      }
    }
    var painHit = todayPain || notePain || pastPain;
    var lowCond = cond != null && cond <= DOUBLES_ROTATION_SHIFT.condGuardMax;
    var guarded = !!painHit || lowCond;

    var why = [];
    if (weakHit) why.push('약점 ' + weakHit);
    if (word) why.push('메모 ‘' + word + '’');
    if (planWord) why.push('훈련계획 ‘' + planWord + '’');
    if (painHit) why.push(painHit + ' 통증');
    if (lowCond) why.push('컨디션 ' + cond);

    var line = 'BWF 슈퍼시리즈 결승 10경기 속도 파라미터로 만든 최적 포지션 모델은 공격 구역을 전위(네트)·후위(공격)로, ' +
      '수비 구역을 좌·우로 나누고 공수 전환 때 직선 이동 경로로 이동 거리를 줄였습니다. ' +
      '남자 복식 전·후위 포지션별 생리 반응 연구는 전위와 후위의 경기 특성이 다르다는 걸 보여 줍니다. ' +
      'BWF 월드투어 데이터 연구에서는 팀원 상대각이 공격 전후진에서 54~90°, 수비 좌우에서 0~18°로 나뉘었고, ' +
      '수직 샷 방향(하향 샷→공격 대형, 상향 샷→수비 리셋)이 전환을 결정했습니다. ' +
      '남자 복식 서브·리시브 전술 연구는 숏 서브 중심에 기습 롱 서브를 섞어 단조로움을 피하라고 권합니다.';
    var cue = [
      '① 하향 샷(스매시·드롭·푸시) 뒤에는 전·후위 — 한 명은 네트 앞(전위), 한 명은 뒤 중앙(후위)으로 공격 대형을 만드세요.',
      '② 상향 샷(리프트·클리어) 뒤에는 좌·우 — 파트너와 나란히 서서 각자 반쪽을 맡는 사이드바이사이드 수비 대형으로 리셋하세요.',
      '③ 전환은 직선 이동 경로로 — 전·후위와 좌·우 대형의 경계를 옆으로 돌지 말고 바로 가로질러 이동 거리를 줄이세요.',
      '④ 하향 샷은 공격 대형, 상향 샷은 수비 리셋 — 수직 샷 방향으로 다음 대형을 미리 읽으세요.',
      '⑤ 팀원 상대각은 공격 전후진 54~90°, 수비 좌우 0~18° — 대형이 너무 벌어지거나 좁아지지 않게 파트너와 각도를 확인하세요.',
      '⑥ 서브는 숏 서브 중심에 기습 롱 서브를 섞어 단조로움을 피하고, 리시브는 높은 타점에서 직선·크로스를 고르세요.',
      tier === 'low' ? '⑦ 초심·D조는 내려 치면 전·후위, 띄우면 좌·우 두 대형만 먼저 — 6구 × 2세트로 천천히.'
        : tier === 'mid' ? '⑦ C조·B조는 하향 샷→전·후위, 상향 샷→좌·우 전환을 직선 이동으로 이어 붙이세요.'
          : '⑦ A조~자강·선수부는 팀원 상대각(공격 54~90°·수비 0~18°)과 수직 샷 방향을 함께 읽고 서브·리시브 전술까지 묶으세요.',
      mode === 'doubles' ? '⑧ 복식은 파트너가 밀린 쪽의 반대편이 비면 내가 먼저 중앙으로 들어와 메우고, 전위는 공격 방향 쪽으로 붙으세요.'
        : '⑧ 단식에서는 파트너가 없으니 같은 원칙을 앞뒤 전환과 중앙 복귀에 적용하세요 — 하향 샷 뒤 전진, 상향 샷 뒤 중앙 리셋.'
    ];
    if (guarded) {
      cue.push('오늘은 ' + (painHit ? painHit + ' 통증' : '컨디션 ' + cond) + '이 있어 깊은 스플릿 스텝과 큰 이동을 줄이고 제자리 대형 확인만 합니다. ' +
        '강도를 ' + DOUBLES_ROTATION_SHIFT.guardSpeedPct + '%로 낮춥니다.' + (painHit ? ' ' + PAIN_RULE.stop : '') + ' 통증이 3/10을 넘으면 멈추세요.');
    }

    var d = t[mode];
    var drills, advice, label, guardLine, rehabLine, brief;
    if (guarded) {
      var gd = DOUBLES_ROTATION_SHIFT.guardDrills[mode];
      drills = [{ name: gd.name, sets: gd.sets[tier] || gd.sets.mid, how: gd.how }];
      minutes = DOUBLES_ROTATION_SHIFT.guardMinutes[mode];
      advice = '오늘은 ' + drills[0].name + '만 — 제자리에서 대형만, 통증 3/10 넘으면 멈추기.';
      label = '가드 · 제자리 대형 확인 60% · 약 ' + minutes + '분';
      guardLine = '오늘은 ' + (painHit ? painHit + ' 통증' : '컨디션 ' + cond) + '이 있어 깊은 스플릿 스텝과 큰 이동을 줄이고 제자리 대형 확인만 합니다. ' +
        '강도를 ' + DOUBLES_ROTATION_SHIFT.guardSpeedPct + '%로 낮춥니다.' + (painHit ? ' ' + PAIN_RULE.stop : '');
      rehabLine = '복식 로테이션 — 오늘은 강도 ' + DOUBLES_ROTATION_SHIFT.guardSpeedPct + '% 제자리 대형 확인 ' + drills[0].sets + '만.';
      brief = '복식 로테이션 — 강도 ' + DOUBLES_ROTATION_SHIFT.guardSpeedPct + '% · 제자리 대형 확인 · ' + t.label + ' · ' + drills[0].sets + '.';
    } else {
      drills = d.drills.map(function (x) { return { name: x.name, sets: x.sets, how: x.how }; });
      advice = d.advice;
      label = (mode === 'doubles' ? '공수 전환·전후위 ↔ 좌우' : '단식 전후 전환·중앙 리셋') + ' · 약 ' + minutes + '분';
      guardLine = '';
      rehabLine = '복식 로테이션 — ' + drills[0].name + ' ' + drills[0].sets + ' → 직선 전환으로 대형 이어 가기.';
      brief = '복식 로테이션 — ' + (mode === 'doubles' ? '하향 샷 전후위 ↔ 상향 샷 좌우' : '하향 샷 전진 ↔ 상향 샷 중앙 리셋') +
        ' · ' + t.label + ' · ' + drills[0].sets + '.';
    }

    var trigger = level === 'weak' ? '오늘 약점으로 ‘' + weakHit + '’를 골랐어요.'
      : level === 'note' ? '오늘 메모에 ‘' + word + '’라고 적었어요.'
        : level === 'plan' ? '오늘 훈련계획에 ‘' + planWord + '’가 들어 있어요.'
          : '오늘은 복식 로테이션 메모가 없어 기본 로테이션 가이드로 보여요.';
    var reason = trigger + ' ' + line;

    return {
      on: true,
      level: level,
      title: DOUBLES_ROTATION_SHIFT.title,
      label: label,
      minutes: minutes,
      tier: tier,
      tierLabel: t.label,
      mode: mode,
      disciplineLabel: disciplineLabel,
      guarded: guarded,
      why: why,
      cue: cue,
      drills: drills,
      reason: reason,
      advice: advice,
      brief: brief,
      short: brief,
      line: guarded
        ? '오늘은 제자리에서 전·후위 ↔ 좌·우 대형만 가볍게 확인하고, 깊은 스플릿 스텝·큰 이동은 쉬세요. 통증이 3/10을 넘으면 그 자리에서 멈춥니다.'
        : d.line,
      guardLine: guardLine,
      rehabLine: rehabLine,
      note: '논문들은 엘리트·남자 복식 경기 데이터와 생리 측정이라 동호인 경기에서는 수치가 조금 다를 수 있어요. ' +
        '파트너 성향과 코트 크기에 맞춰 팀원 상대각·서브 비율을 조절하고, 무릎·발목·아킬레스건·발바닥·허리가 아프면 강도를 낮추고 통증이 3/10을 넘으면 멈추세요.',
      source: DOUBLES_ROTATION_SHIFT.source,
      sourceShort: DOUBLES_ROTATION_SHIFT.sourceShort,
      stats: DOUBLES_ROTATION_SHIFT_STATS
    };
  }

  /* ---------- 허리·요추 과부하 보호 · 코어 안정화 & 회전 지구력 (bm-v1.230.0) ----------
   * [SAT25] Satra & Bhurke (2025), IOSR Journal of Sports and Physical Education 12(5)
   *   (DOI: 10.9790/6737-1205010612) — 허리 통증이 4주 이상 있는 여자 동호인 128명(18~40세) 단면 연구:
   *   몸통 굴곡·신전 지구력, 좌·우 측면 플랭크, 좌·우 굴곡-회전(FLEX-ROT) 지구력을 재고 Modified ODI와 비교.
   *   · 우측 굴곡-회전 지구력이 중등도 장애군에서 유의하게 높음(p = 0.0313) · ODI와 약한 양의 상관(r = 0.1741)
   *   · 측면 플랭크 평균 우 75.27초 · 좌 67.70초(좌우 비대칭 신호)
   *   → 일반 코어 강화만이 아니라 '동작별·좌우별' 지구력 비대칭을 봐야 한다는 결론.
   * [SMI23] Smith, Jessop, Grimes & Baczala (2023), Int J Racket Sports Sci 5(2):1-8
   *   (DOI: 10.30827/ijrss.33234) — 국가·국제 수준 선수 19명에 IMU 센서(요추 5번·라켓 다리 정강이):
   *   경기(match play) 때 하체 앞·뒤 코너 이동의 최대 기계적 하중이 예측 가능한 멀티피드보다 유의하게 크고 변동도 큼.
   *   → 경기 하중은 예측 가능한 멀티피드로 대비할 수 없음, 불규칙(unpredictable) 피딩을 권장.
   * [SHA25] Shaharudin, Che Muhamed & Yusof (2025), Research in Sports Medicine
   *   (DOI: 10.1080/15438627.2025.2596737) — 엘리트 배드민턴 부상 체계적 문헌고찰(11편):
   *   지난 1년 부상 경험 45% 이상, 몸통 부상 중 허리(요추)가 가장 흔함.
   *   코어 안정화 훈련 주 3회·40분·6주 + 마사지 병행 연구에서 허리 부상군의 통증(VAS)이 더 감소.
   * [FEN23] Feng & Wang (2023), Revista Brasileira de Medicina do Esporte 29
   *   (DOI: 10.1590/1517-8692202329012022_0255 · SciELO PCH35GrCYHVnLZzmzMbgrZq) —
   *   허리 부상 배드민턴 선수 60명 무작위 대조시험: 대조군 전통 마사지 + 실험군 코어 안정화 훈련 주 3회 40분 × 6주.
   *   실험군 허리 굴곡·신전·좌우 측굴 가동범위 유의 개선(P < 0.01), 통증 감소가 더 빠르고 컸음.
   * 분기: prevent(기본 — 3단계 허리·코어 안정화 안내) /
   *   detail(허리·요통·요추·디스크·골반·척추·등허리 키워드 — 3단계 상세) /
   *   load(점프·스매시·과신전 부하가 높은 날 또는 편측 회전 불균형 신호) /
   *   pain(오늘 허리 통증·메모 통증 — 급성 완화 단계, guarded) /
   *   acute(다리 저림·방사통·수면 중 통증·전방 굴곡 시 급성 악화 — 즉시 중단·병원 진료, guarded).
   * 가드: 컨디션 4 이하도 점프 스매시·과신전을 빼고 급성 완화·가벼운 코어 안정화(강도 60%).
   * 같은 입력이면 항상 같은 결과(순수 함수). */
  var LUMBAR_CORE_LOAD = {
    title: '허리·요추 과부하 보호 · 코어 안정화 & 회전 지구력',
    label: '3단계 코어 안정화 · 주 3회 40분(6주)',
    minutes: 40,
    detailMinutes: 40,
    painMinutes: 12,
    lightMinutes: 12,
    perWeek: 3,
    rehabWeeks: 6,
    painSafeMax: 3,
    condGuardMax: 4,
    guardSpeedPct: 60,
    asymPct: 20,
    hardIntensity: 8,
    longMinutes: 90,
    perWeekLabel: '주 3회 × 40분 코어 안정화 + 스트레칭 (총 6주)',
    words: ['허리', '요통', '요추', '허리통증', '허리 통증', '허리디스크', '디스크', '골반', '척추', '등허리'],
    painWords: ['통증', '아파', '아프', '아픈', '뻐근', '찌릿', '쑤시', '당김', '당겨', '시큰', '불편', '결림', '결려', '뻣뻣'],
    acuteWords: ['저림', '다리가 저', '방사통', '엉덩이까지', '종아리까지', '발까지', '수면 중', '자다가', '잠에서', '밤에 아', '전방 굴곡', '숙이면', '앞으로 숙이', '숙일 때', '마비', '감각이 없', '힘이 빠'],
    loadWords: ['과신전', '젖히', '점프 스매시', '연속 스매시', '점프', '스매시'],
    imbalanceWords: ['한쪽', '좌우', '비대칭', '왼쪽만', '오른쪽만', '돌릴 때', '회전이 안', '비틀'],
    trainWords: ['스매시', '점프', '풋워크'],
    painAreas: ['허리'],
    tiers: {
      low: {
        label: '초심~D조',
        sidePlank: '15초 × 좌우 2세트',
        flexRot: '8회 × 좌우 1세트',
        deadbug: '8회 × 2세트',
        birddog: '8회 × 2세트',
        stretch: '고양이-소 8회 + 엉덩이 앞 스트레칭 20초 × 좌우 2회',
        cue: '초심~D조는 측면 플랭크 15초 × 좌우 2세트, 굴곡-회전 8회 × 좌우 1세트부터 — 좌우 같은 횟수로 하고 주 3회 40분(6주).'
      },
      mid: {
        label: 'C~B조',
        sidePlank: '30초 × 좌우 3세트',
        flexRot: '12회 × 좌우 2세트',
        deadbug: '10회 × 3세트',
        birddog: '10회 × 3세트',
        stretch: '고양이-소 10회 + 엉덩이 앞·옆 스트레칭 30초 × 좌우 2회',
        cue: 'C~B조는 측면 플랭크 30초 × 3세트, 굴곡-회전 12회 × 좌우 2세트 — 매주 좌우 시간 차이를 기록하며 주 3회 40분(6주).'
      },
      high: {
        label: 'A조~자강·선수부',
        sidePlank: '45초 × 좌우 3세트',
        flexRot: '15회 × 좌우 3세트',
        deadbug: '12회 × 3세트',
        birddog: '12회 × 3세트',
        stretch: '고양이-소 12회 + 엉덩이 앞·옆 스트레칭 40초 × 좌우 2회',
        cue: 'A조~자강·선수부는 측면 플랭크 45초 × 3세트, 굴곡-회전 15회 × 좌우 3세트 — 마지막 세트에서 약한 쪽이 먼저 무너지는지 기록하며 주 3회 40분(6주).'
      }
    },
    lightSteps: [
      { name: '오늘은 점프 스매시·연속 스매시·과신전 빼기',
        how: '컨디션이 4 이하인 날은 점프 스매시, 연속 스매시, 허리를 뒤로 젖히는 과신전 동작을 빼고 다음 훈련으로 미룹니다.' },
      { name: '가벼운 코어 안정화(강도 60%) — 측면 플랭크 시간 절반·굴곡-회전 횟수 절반',
        how: '측면 플랭크와 굴곡-회전 지구력은 평소 시간·횟수의 절반만, 좌우 같은 횟수로 가볍게 합니다. 허리가 뜨거나 통증이 3/10을 넘으면 그 자리에서 멈추세요.' },
      { name: '스트레칭 병행 — 고양이-소·엉덩이 앞 스트레칭 20~30초',
        how: '통증 없는 범위에서 고양이-소와 엉덩이 앞 스트레칭을 20~30초씩 좌우로 부드럽게 늘립니다.' },
      { name: '빨간불 — 다리 저림·방사통·수면 중 통증·앞으로 숙일 때 급성 악화면 즉시 중단·병원 진료',
        how: '다리 저림, 방사통, 수면 중 통증, 앞으로 숙일 때 급성 악화가 있으면 훈련을 즉시 멈추고 정형외과·재활의학과 진료를 먼저 받으세요.' }
    ],
    painSteps: [
      { name: '오늘은 스매시·점프 스매시·과신전 제외 — 통증 3/10 넘으면 그 자리에서 멈추기',
        how: '허리가 아프거나 뻐근한 날은 스매시, 점프 스매시, 허리를 뒤로 젖히는 과신전 동작을 빼세요. 통증이 3/10을 넘으면 참지 말고 바로 멈춥니다.' },
      { name: '급성 완화 — 편안한 자세로 호흡하며 통증 3/10 이하까지 안정',
        how: '편안한 자세로 눕거나 엎드려 천천히 호흡하며, 둔부와 복부에 가볍게 힘을 주기만 합니다. 억지로 숙이거나 비틀지 말고 통증이 가라앉을 때까지 기다리세요.' },
      { name: '가벼운 코어 안정화(강도 60%) — 무릎 대고 측면 버티기·데드버그 천천히',
        how: '측면 플랭크는 무릎을 대고 버티는 버전으로 10~15초, 데드버그는 천천히 8회만 합니다. 통증이 3/10을 넘으면 멈추고, 다음 날 아침 허리 상태를 확인하세요.' },
      { name: '스트레칭은 통증 없는 범위에서만 · 다리 저림·방사통·수면 중 통증·앞으로 숙일 때 급성 악화면 즉시 중단·병원 진료',
        how: '고양이-소와 엉덩이 앞 스트레칭은 통증 없는 범위에서만 20초씩 합니다. 다리 저림, 방사통, 수면 중 통증, 앞으로 숙일 때 급성 악화가 있으면 스트레칭도 멈추고 병원 진료를 먼저 받으세요.' }
    ],
    acuteSteps: [
      { name: '오늘 훈련 즉시 중단 — 스윙·점프·코어 드릴 모두 쉬기',
        how: '허리 통증이 급성으로 악화되었거나 다리로 저림·방사통이 내려오면 오늘은 라켓을 잡지 않습니다. 스윙·점프·코어 드릴을 모두 멈추세요.' },
      { name: '편안한 자세로 눕거나 엎드려 쉬기 — 억지로 숙이거나 비틀지 않기',
        how: '누워서 무릎을 세우거나 옆으로 누워 편한 자세로 쉽니다. 앞으로 깊게 숙이기, 허리 비틀기, 무거운 것 들기를 하지 마세요.' },
      { name: '다리 저림·방사통·수면 중 통증·전방 굴곡 시 급성 악화 → 정형외과·재활의학과 진료',
        how: '다리 저림·방사통·수면 중 통증·앞으로 숙일 때 급성 악화·감각 이상·힘 빠짐이 있으면 정형외과나 재활의학과에서 허리(요추·디스크)를 확인받으세요.' },
      { name: '통증이 3/10 이하로 내려오면 급성 완화 단계부터 다시 — 6주 코어 안정화는 진료와 상의해 진행',
        how: '통증이 3/10 이하로 내려오면 급성 완화 단계부터 천천히 다시 시작합니다. 6주 코어 안정화·회전 균형 계획은 진료 받은 뒤 상의해 진행하세요.' }
    ]
  };
  var LUMBAR_CORE_LOAD_STATS = {
    minutes: LUMBAR_CORE_LOAD.minutes,
    detailMinutes: LUMBAR_CORE_LOAD.detailMinutes,
    painMinutes: LUMBAR_CORE_LOAD.painMinutes,
    lightMinutes: LUMBAR_CORE_LOAD.lightMinutes,
    perWeek: LUMBAR_CORE_LOAD.perWeek,
    rehabWeeks: LUMBAR_CORE_LOAD.rehabWeeks,
    painSafeMax: LUMBAR_CORE_LOAD.painSafeMax,
    condGuardMax: LUMBAR_CORE_LOAD.condGuardMax,
    guardSpeedPct: LUMBAR_CORE_LOAD.guardSpeedPct,
    asymPct: LUMBAR_CORE_LOAD.asymPct,
    hardIntensity: LUMBAR_CORE_LOAD.hardIntensity,
    longMinutes: LUMBAR_CORE_LOAD.longMinutes,
    randomFeedPct: [30, 50, 70],
    nLbp: 128, rctN: 60, nImu: 19, reviewN: 11, eliteInjuredPct: 45,
    sidePlankRightSec: 75.27, sidePlankLeftSec: 67.70, flexRotP: 0.0313,
    steps: 3, lightSteps: 4, painSteps: 4, acuteSteps: 4,
    tiers: 3, doiCount: 4, scieloCount: 1
  };
  LUMBAR_CORE_LOAD.source = 'Satra & Bhurke, IOSR Journal of Sports and Physical Education 12(5), 2025 ' +
    '(DOI: 10.9790/6737-1205010612) · ' +
    'Smith, Jessop, Grimes & Baczala, International Journal of Racket Sports Science 5(2):1-8, 2023 ' +
    '(DOI: 10.30827/ijrss.33234) · ' +
    'Shaharudin, Che Muhamed & Yusof, Research in Sports Medicine 2025 ' +
    '(DOI: 10.1080/15438627.2025.2596737) · ' +
    'Feng & Wang, Revista Brasileira de Medicina do Esporte 2023;29 ' +
    '(DOI: 10.1590/1517-8692202329012022_0255 · SciELO PCH35GrCYHVnLZzmzMbgrZq)';
  LUMBAR_CORE_LOAD.sourceShort = '참고 논문 · Satra & Bhurke 2025 IOSR-JSPE (허리 통증 여자 동호인 128명: 일반 코어 힘보다 굴곡-회전 지구력 좌우 비대칭·측면 플랭크 차이가 허리 장애와 연관) · ' +
    'Smith 2023 Int J Racket Sports Sci (선수 19명 충격 센서: 경기 때 허리·라켓 다리 하중이 예측 가능한 멀티피드보다 유의하게 큼 → 불규칙 피딩) · ' +
    'Shaharudin 2025 Res Sports Med (엘리트 선수 부상 리뷰 11편: 몸통 부상 중 허리가 가장 흔함, 코어 안정화 주 3회 40분·6주) · ' +
    'Feng & Wang 2023 Rev Bras Med Esporte (허리 부상 선수 60명 6주 코어 안정화 RCT: 주 3회 40분 + 스트레칭·마사지 → 허리 가동범위·통증 개선)';

  /* 급수 → 허리·코어 단계 (low 초심~D조 / mid C~B조 / high A조~자강·선수부) */
  function lumbarCoreTierOf(level) {
    var tier = GRADE_TIER[gradeOf(level)];
    if (tier == null || tier < 0) return 'mid';
    if (tier <= 1) return 'low';
    if (tier <= 3) return 'mid';
    return 'high';
  }

  /* lumbarCoreGuide(entry, profile)
   *   entry: { weakness, todayWeak, note, plan, done, cond, intensity, minutes, pain, todayPains }
   *   → { on, level:'acute'|'pain'|'detail'|'load'|'prevent', title, label, minutes, tier, tierLabel,
   *       guarded, perWeekLabel, why[], steps[], cue[], reason, advice, brief, short, line, guardLine,
   *       rehabLine, note, source, sourceShort, stats }
   * 일반 상태는 3단계 예방 안내(prevent) — ① 급성 완화 ② 코어 안정화·회전 균형(주 3회 40분·6주) ③ 코트 복귀(불규칙 피딩).
   * 허리·요통·요추·디스크·골반·척추·등허리 키워드는 detail, 점프·스매시·과신전 부하가 높거나 편측 회전 불균형 신호는 load.
   * 오늘 허리 통증·메모 통증은 pain(guarded, 급성 완화 12분).
   * 다리 저림·방사통·수면 중 통증·전방 굴곡 시 급성 악화는 acute(guarded, 0분 — 즉시 중단·병원 진료).
   * 컨디션 4 이하도 점프 스매시·과신전을 빼고 가벼운 코어 안정화(강도 60%)로 전환(guarded). */
  function lumbarCoreGuide(entry, profile) {
    entry = entry || {};
    var prof = guideProfileOf(profile);
    var tier = lumbarCoreTierOf(prof.level);
    var t = LUMBAR_CORE_LOAD.tiers[tier];
    var weak = (entry.weakness || entry.weakSkills || []).filter(Boolean).map(String);
    var done = (entry.done || []).filter(Boolean).map(String);
    var noteText = String(entry.note != null ? entry.note : (entry.text || ''));
    var planText = String(entry.plan != null ? entry.plan
      : (entry.trainingPlan != null ? entry.trainingPlan : (entry.trainPlan || '')));
    var pains = (entry.pain || []).filter(Boolean).map(String);
    var todayPains = (entry.todayPains || entry.pain || []).filter(Boolean).map(String);
    var painAll = U.uniq(pains.concat(todayPains));
    var cond = entry.cond == null || entry.cond === '' ? null : Number(entry.cond);
    var intensity = entry.intensity == null || entry.intensity === '' ? null : Number(entry.intensity);
    var minutes = entry.minutes == null || entry.minutes === '' ? null : Number(entry.minutes);

    function wordIn(text, list) {
      for (var x = 0; x < list.length; x++) if (String(text).indexOf(list[x]) >= 0) return list[x];
      return '';
    }
    function areaIn(list) {
      for (var x = 0; x < list.length; x++) {
        if (LUMBAR_CORE_LOAD.painAreas.indexOf(String(list[x])) >= 0) return String(list[x]);
      }
      return '';
    }
    var todayLumbar = areaIn(todayPains);
    var pastLumbar = areaIn(painAll);
    var noteWord = wordIn(noteText, LUMBAR_CORE_LOAD.words);
    var weakWord = '';
    for (var i = 0; i < weak.length && !weakWord; i++) {
      var ww = wordIn(weak[i], LUMBAR_CORE_LOAD.words);
      if (ww) weakWord = weak[i];
    }
    var doneWord = '';
    for (var d = 0; d < done.length && !doneWord; d++) {
      var dd = wordIn(done[d], LUMBAR_CORE_LOAD.words);
      if (dd) doneWord = done[d];
    }
    var planWord = wordIn(planText, LUMBAR_CORE_LOAD.words);
    var acuteWord = wordIn(noteText, LUMBAR_CORE_LOAD.acuteWords);
    var painWord = wordIn(noteText, LUMBAR_CORE_LOAD.painWords);
    var imbalanceWord = wordIn(noteText, LUMBAR_CORE_LOAD.imbalanceWords);
    var extensionWord = wordIn(noteText, ['과신전', '젖히']);
    var trainDone = '';
    for (var td = 0; td < done.length && !trainDone; td++) {
      var tw = wordIn(done[td], LUMBAR_CORE_LOAD.trainWords);
      if (tw) trainDone = done[td];
    }
    var hardLoad = !!trainDone && ((intensity != null && intensity >= LUMBAR_CORE_LOAD.hardIntensity) ||
      (minutes != null && minutes >= LUMBAR_CORE_LOAD.longMinutes));
    var context = !!todayLumbar || !!pastLumbar || !!noteWord || !!weakWord || !!doneWord || !!planWord;
    var acute = !!acuteWord && (context || !!imbalanceWord);
    var painNow = !acute && (!!todayLumbar || (!!context && !!painWord));
    var detail = !acute && !painNow && context;
    var loadHit = !acute && !painNow && !detail && (hardLoad || !!extensionWord || !!imbalanceWord);
    var redFlag = acute || (!!acuteWord && context);
    var lowCond = cond != null && cond <= LUMBAR_CORE_LOAD.condGuardMax;
    var level = acute ? 'acute' : (painNow ? 'pain' : (detail ? 'detail' : (loadHit ? 'load' : 'prevent')));
    var guarded = acute || painNow || lowCond;
    var light = lowCond && !acute && !painNow;
    var totalMinutes = acute ? 0
      : (painNow || lowCond) ? LUMBAR_CORE_LOAD.painMinutes
        : (detail ? LUMBAR_CORE_LOAD.detailMinutes : LUMBAR_CORE_LOAD.minutes);

    var why = [];
    if (todayLumbar) why.push('오늘 ' + todayLumbar + ' 통증');
    else if (pastLumbar) why.push('최근 일지 ' + pastLumbar + ' 통증');
    if (noteWord && (acuteWord || painWord)) why.push('메모 ‘' + noteWord + '’');
    else if (noteWord) why.push('메모 ‘' + noteWord + '’');
    if (acuteWord && why.indexOf('메모 ‘' + (noteWord || acuteWord) + '’') < 0) why.push('메모 ‘' + acuteWord + '’');
    if (imbalanceWord && why.indexOf('메모 ‘' + imbalanceWord + '’') < 0) why.push('메모 ‘' + imbalanceWord + '’');
    if (extensionWord && why.indexOf('메모 ‘' + extensionWord + '’') < 0) why.push('메모 ‘' + extensionWord + '’');
    if (weakWord) why.push('약점 ' + weakWord);
    if (planWord) why.push('훈련계획 ‘' + planWord + '’');
    if (loadHit && hardLoad && !why.length) why.push('점프·스매시 고부하' + (intensity != null && intensity >= LUMBAR_CORE_LOAD.hardIntensity ? ' · 강도 ' + intensity : ' · ' + minutes + '분'));
    if (lowCond) why.push('컨디션 ' + cond);

    var paint = LUMBAR_CORE_LOAD.painSafeMax;
    var redSentence = '다리 저림·방사통·수면 중 통증·앞으로 숙일 때 급성 악화가 있으면 즉시 중단하고 병원(정형외과·재활의학과) 진료를 먼저 받으세요.';
    var line = '배드민턴의 스매시·점프 착지·상체 회전은 허리(요추)에 부담을 크게 줍니다. 엘리트 선수 부상 리뷰에서는 허리가 몸통 부상 중 가장 흔한 부위였고, ' +
      '허리 부상 배드민턴 선수 60명을 대상으로 한 6주 연구에서는 주 3회 40분 코어 안정화 훈련에 스트레칭·마사지를 병행한 쪽의 허리 가동범위와 통증이 더 좋아졌습니다. ' +
      '허리 통증이 있는 여자 동호인 128명 연구에서는 일반 코어 힘보다 굴곡-회전 지구력의 좌우 비대칭이 허리 장애와 이어졌습니다. ' +
      '선수 19명에게 충격 센서를 단 연구에서는 경기 때 허리와 라켓 다리 하중이 예측 가능한 멀티피드보다 유의하게 컸습니다.';
    var phase1 = {
      name: '1단계 급성 완화 — 스매시·점프·과신전 멈추고 통증 3/10 이하까지 가라앉히기',
      how: '허리가 아프거나 뻐근한 날은 스매시·점프 스매시·허리를 뒤로 젖히는 과신전 동작을 멈추고, 편안한 자세로 호흡하며 둔부와 복부에 가볍게 힘을 주기만 합니다. ' +
        '통증이 ' + paint + '/10 이하로 가라앉을 때까지 스윙은 쉬고, 다리 저림·방사통·수면 중 통증·앞으로 숙일 때 급성 악화가 있으면 이 단계 대신 바로 병원 진료를 받으세요.'
    };
    var phase2 = {
      name: '2단계 코어 안정화·회전 균형 — 측면 플랭크 ' + t.sidePlank + ' · 굴곡-회전 ' + t.flexRot + ' · 스트레칭 병행',
      how: '주 3회 40분 코어 안정화 + 스트레칭을 6주 병행합니다. 좌·우 측면 플랭크와 좌·우 굴곡-회전 지구력을 같은 시간·횟수로 재고, 약한 쪽이 먼저 무너지거나 ' +
        LUMBAR_CORE_LOAD.asymPct + '% 넘게 차이 나면 그쪽을 1세트 더 합니다. 데드버그 ' + t.deadbug + ' · 버드독 ' + t.birddog + ' — 허리가 뜨지 않는 범위에서만 하고, ' +
        '일반 코어만 반복하지 말고 좌우·동작별 지구력 차이를 매주 기록하세요. 스트레칭은 ' + t.stretch + '.'
    };
    var phase3 = {
      name: '3단계 코트 복귀 — 예측 가능한 멀티피드에서 불규칙(랜덤) 피딩으로 점진 전환',
      how: '예측 가능한 멀티피드만으로는 경기 때 허리 하중을 대비할 수 없습니다. 통증이 ' + paint + '/10 이하로 내려오면 짧은 랠리부터 시작해 피딩의 30%를 불규칙(랜덤)으로 섞고, ' +
        '다음 주 50% → 70% 순서로 늘립니다. 스매시·점프 스매시는 주 1회부터, 허리를 젖히는 과신전 동작은 마지막에 넣고 다음 날 아침 허리 상태를 확인하세요.'
    };
    var cue = [
      '① 허리가 아프거나 뻐근하면 스매시·점프 스매시·허리를 뒤로 젖히는 과신전 동작을 먼저 줄이고, 통증 ' + paint + '/10을 넘으면 그 자리에서 멈추세요.',
      '② 급성 완화 → 코어 안정화·회전 균형 → 코트 복귀 3단계 — 주 3회 40분 코어 안정화 + 스트레칭을 6주 병행합니다.',
      '③ 일반 코어만 반복하지 말고 좌·우 측면 플랭크와 좌·우 굴곡-회전 지구력을 같은 시간·횟수로 재서, 약한 쪽이 먼저 무너지거나 ' + LUMBAR_CORE_LOAD.asymPct + '% 넘게 차이 나면 그쪽을 1세트 더 하세요.',
      '④ 측면 플랭크는 머리·어깨·골반·발이 일직선인지, 허리가 아래로 처지지 않는지 보고 좌우 시간을 매주 기록하세요.',
      '⑤ 예측 가능한 멀티피드만으로는 경기 때 허리 하중을 대비할 수 없습니다 — 복귀 단계에서 피딩의 30% → 50% → 70%를 불규칙(랜덤)으로 섞으세요.',
      '⑥ 빨간불 — ' + redSentence,
      '⑦ ' + t.cue
    ];
    if (guarded && !acute) {
      var cueWord = noteWord || painWord || imbalanceWord;
      var cueLead = painNow
        ? (todayLumbar ? '오늘 ' + todayLumbar + ' 통증이 있어' : '메모의 ‘' + cueWord + '’' + withJosa(cueWord, '이', '가') + ' 있어')
        : '컨디션 ' + cond + '이라';
      cue.push('오늘은 ' + cueLead + ' 점프 스매시·과신전 동작은 빼고 급성 완화·가벼운 코어 안정화·스트레칭으로 강도를 ' +
        LUMBAR_CORE_LOAD.guardSpeedPct + '%로 낮춥니다. 통증이 ' + paint + '/10을 넘으면 그 자리에서 멈추세요.');
    }

    if (acute) {
      var aSteps = LUMBAR_CORE_LOAD.acuteSteps.map(function (s) { return { name: s.name, how: s.how }; });
      var aTrigger = todayLumbar ? '오늘 ' + withJosa(todayLumbar, '을', '를') + ' 아픈 부위로 남겼어요.'
        : '메모에 ‘' + (acuteWord || noteWord) + '’라고 적었어요.';
      return {
        on: true,
        level: level,
        title: LUMBAR_CORE_LOAD.title,
        label: '급성 — 오늘 훈련 중단 · 병원 진료',
        minutes: 0,
        tier: tier,
        tierLabel: t.label,
        guarded: true,
        perWeekLabel: LUMBAR_CORE_LOAD.perWeekLabel,
        why: why,
        steps: aSteps,
        cue: cue,
        reason: aTrigger + ' 다리 저림·방사통·수면 중 통증·앞으로 숙일 때 급성 악화는 허리(요추·디스크)를 먼저 확인해야 하는 빨간불이에요. 오늘은 라켓을 쉬고 병원 진료를 먼저 받으세요.',
        advice: '오늘은 훈련 중단 — 다리 저림·방사통·수면 중 통증·앞으로 숙일 때 급성 악화면 병원 진료 먼저.',
        brief: '허리·코어 급성 — 오늘 훈련 중단, 병원(정형외과·재활의학과) 진료.',
        short: '허리·코어 급성 — 오늘 훈련 중단, 병원 진료.',
        line: line,
        guardLine: (todayLumbar ? '오늘 ' + todayLumbar + ' 통증이 있어'
          : '메모 ‘' + (acuteWord || noteWord) + '’' + withJosa(acuteWord || noteWord, '이', '가') + ' 있어') +
          ' 오늘은 스윙·점프·코어 드릴을 즉시 중단합니다. ' + PAIN_RULE.stop + ' ' + redSentence,
        rehabLine: '허리·코어 급성 — 오늘 훈련 중단, 병원(정형외과·재활의학과) 진료.',
        note: '다리 저림·방사통이 있으면 억지로 스트레칭하거나 비틀지 마세요. 통증이 ' + paint + '/10 이하로 내려오면 급성 완화 단계부터 다시 시작하고, 6주 코어 안정화는 진료와 상의해 진행하세요.',
        source: LUMBAR_CORE_LOAD.source,
        sourceShort: LUMBAR_CORE_LOAD.sourceShort,
        stats: LUMBAR_CORE_LOAD_STATS
      };
    }

    if (painNow) {
      var pSteps = LUMBAR_CORE_LOAD.painSteps.map(function (s) { return { name: s.name, how: s.how }; });
      var pNoteBase = '메모에 ‘' + (noteWord || painWord) + '’';
      var pTrigger = todayLumbar ? '오늘 ' + withJosa(todayLumbar, '을', '를') + ' 아픈 부위로 남겼어요.'
        : withJosa(pNoteBase, '이', '가') + ' 적혀 있어요.';
      return {
        on: true,
        level: level,
        title: LUMBAR_CORE_LOAD.title,
        label: '통증 — 급성 완화 · 가벼운 코어 안정화 · 약 ' + LUMBAR_CORE_LOAD.painMinutes + '분',
        minutes: LUMBAR_CORE_LOAD.painMinutes,
        tier: tier,
        tierLabel: t.label,
        guarded: true,
        perWeekLabel: LUMBAR_CORE_LOAD.perWeekLabel,
        why: why,
        steps: pSteps,
        cue: cue,
        reason: pTrigger + ' 허리 통증·뻐근함이 있을 때는 스매시·점프 스매시·과신전을 피하고, 통증 없는 범위의 급성 완화와 가벼운 코어 안정화·스트레칭으로 지켜 주는 게 먼저예요.',
        advice: '오늘은 스매시·점프 스매시·과신전 제외 — 급성 완화로 통증 3/10 이하까지, 무릎 대고 측면 버티기·데드버그 천천히.',
        brief: '허리·코어 통증 — 스매시·점프 스매시·과신전 제외, 급성 완화 + 가벼운 코어 안정화·스트레칭 · 약 ' + LUMBAR_CORE_LOAD.painMinutes + '분.',
        short: '허리·코어 통증 — 스매시·점프 스매시·과신전 제외, 급성 완화 + 가벼운 코어 안정화.',
        line: line,
        guardLine: (todayLumbar ? '오늘 ' + todayLumbar + ' 통증으로'
          : '메모의 ‘' + (noteWord || painWord) + '’' + withJosa(noteWord || painWord, '으로', '로')) +
          ' 오늘은 스매시·점프 스매시·과신전을 제외하고 급성 완화·가벼운 코어 안정화·스트레칭만 합니다. ' + PAIN_RULE.stop +
          ' 통증이 ' + paint + '/10을 넘으면 그 자리에서 멈추세요. ' + (redFlag ? redSentence : ''),
        rehabLine: '허리·코어 통증 — 오늘은 스매시·점프 스매시·과신전 제외, 급성 완화·가벼운 코어 안정화만.',
        note: '통증이 있는 날은 무게를 욕심내지 말고 통증 ' + paint + '/10 이하에서만 하세요. 통증이 3/10을 넘거나 다리 저림·방사통·수면 중 통증·앞으로 숙일 때 급성 악화가 있으면 훈련을 멈추고 병원 진료를 먼저 받으세요. ' + redSentence,
        source: LUMBAR_CORE_LOAD.source,
        sourceShort: LUMBAR_CORE_LOAD.sourceShort,
        stats: LUMBAR_CORE_LOAD_STATS
      };
    }

    var steps;
    if (light) {
      steps = LUMBAR_CORE_LOAD.lightSteps.map(function (s) { return { name: s.name, how: s.how }; });
    } else {
      steps = [phase1, phase2, phase3];
    }
    var trigger2 = weakWord ? '오늘 약점으로 ‘' + weakWord + '’를 골랐어요.'
      : noteWord ? '오늘 메모에 ‘' + noteWord + '’라고 적었어요.'
        : imbalanceWord ? '오늘 메모에 ‘' + imbalanceWord + '’라고 적었어요.'
          : extensionWord ? '오늘 메모에 ‘' + extensionWord + '’라고 적었어요.'
            : pastLumbar ? '최근 일지에서 ' + withJosa(pastLumbar, '을', '를') + ' 아픈 부위로 남겼어요.'
              : planWord ? '오늘 훈련계획에 ‘' + planWord + '’가 들어 있어요.'
                : hardLoad ? '오늘 ' + trainDone + '를 ' + (intensity != null && intensity >= LUMBAR_CORE_LOAD.hardIntensity ? '강도 ' + intensity + '로' : (minutes || 0) + '분 하면서') + ' 지치게 했어요.'
                  : '오늘은 허리 메모가 없어요.';
    var reason = trigger2 + (light
      ? ' 컨디션이 ' + LUMBAR_CORE_LOAD.condGuardMax + ' 이하라 점프 스매시·과신전을 빼고 급성 완화·가벼운 코어 안정화·스트레칭으로 강도를 ' + LUMBAR_CORE_LOAD.guardSpeedPct + '%로 낮춥니다.'
      : level === 'load'
        ? ' 점프·스매시·과신전 부하가 높거나 회전이 한쪽으로 치우치는 신호예요. 오늘은 3단계 중 2단계 코어 안정화·회전 균형(주 3회 40분·6주)을 바로 시작하고, 좌우 측면 플랭크·굴곡-회전 지구력 차이를 기록하세요.'
        : detail
          ? ' 허리·요추 키워드가 있어 3단계 상세 안내로 — 급성 완화 → 코어 안정화·회전 균형(주 3회 40분·6주, 좌우 지구력 비대칭 체크) → 코트 복귀(불규칙 랜덤 피딩)를 지킵니다.'
          : ' 허리는 스매시·점프 착지·상체 회전이 겹칠 때 부담이 커요. 3단계 허리·코어 안정화 안내로 미리 지켜 두세요.');
    var advice = light
      ? '오늘은 컨디션 ' + cond + '이라 점프 스매시·과신전은 빼고 가벼운 코어 안정화(강도 60%)·스트레칭만 — 통증 3/10 넘으면 멈추기.'
      : level === 'load'
        ? '오늘은 점프·스매시 양을 줄이고 2단계 코어 안정화·회전 균형 — 측면 플랭크 ' + t.sidePlank + ' · 굴곡-회전 ' + t.flexRot + ' 좌우 차이 기록.'
        : detail ? '3단계 상세 — 측면 플랭크 ' + t.sidePlank + ' · 굴곡-회전 ' + t.flexRot + '부터. 주 3회 40분(6주) + 복귀 때 불규칙 피딩.'
          : '3단계 예방 — 측면 플랭크 ' + t.sidePlank + ' · 굴곡-회전 ' + t.flexRot + ' · 주 3회 40분(6주).';
    var brief = light
      ? '허리·코어 가드 — 컨디션 ' + cond + ' · 점프 스매시·과신전 제외, 가벼운 코어 안정화·스트레칭.'
      : level === 'load'
        ? '허리·코어 부하 주의 — 점프·스매시·과신전 부하·회전 편측 신호 · 2단계 코어 안정화·회전 균형(주 3회 40분·6주).'
        : detail ? '허리·코어 상세 — 3단계 · 측면 플랭크 ' + t.sidePlank + ' · 굴곡-회전 ' + t.flexRot + ' · 불규칙 피딩 복귀.'
          : '허리·코어 예방 — 3단계 · 코어 안정화·회전 균형 · 주 3회 40분(6주).';
    var label = light ? '가드 · 가벼운 코어 안정화·스트레칭 · 약 ' + LUMBAR_CORE_LOAD.lightMinutes + '분'
      : level === 'load' ? '부하 주의 · 코어 안정화·회전 균형 · 주 3회 40분(6주)'
        : detail ? '3단계 상세 · 주 3회 40분(6주)' : LUMBAR_CORE_LOAD.label;
    var guardLine = light
      ? '오늘은 컨디션 ' + cond + '이라 점프 스매시·과신전을 빼고 가벼운 코어 안정화·스트레칭으로 강도를 ' +
        LUMBAR_CORE_LOAD.guardSpeedPct + '%로 낮춥니다. 통증이 ' + paint + '/10을 넘으면 그 자리에서 멈추세요.'
      : '';
    var extraCue = redFlag && !guarded ? ' ' + redSentence : '';

    return {
      on: true,
      level: level,
      title: LUMBAR_CORE_LOAD.title,
      label: label,
      minutes: totalMinutes,
      tier: tier,
      tierLabel: t.label,
      guarded: guarded,
      perWeekLabel: LUMBAR_CORE_LOAD.perWeekLabel,
      why: why,
      steps: steps,
      cue: cue,
      reason: reason + extraCue,
      advice: advice,
      brief: brief,
      short: brief,
      line: light
        ? '오늘은 점프 스매시·과신전을 빼고 가벼운 코어 안정화와 스트레칭만 — 통증이 ' + paint + '/10을 넘으면 그 자리에서 멈춥니다.'
        : line,
      guardLine: guardLine,
      rehabLine: light ? '허리·코어 — 오늘은 강도 ' + LUMBAR_CORE_LOAD.guardSpeedPct + '% 가벼운 코어 안정화·스트레칭만.'
        : level === 'load' ? '허리·코어 부하 주의 — 2단계 코어 안정화·회전 균형 · 좌우 측면 플랭크·굴곡-회전 지구력 비대칭 체크.'
          : detail ? '허리·코어 상세 — 3단계 · 측면 플랭크 ' + t.sidePlank + ' · 굴곡-회전 ' + t.flexRot + ' · 주 3회 40분(6주) · 복귀 불규칙 피딩.'
            : '허리·코어 예방 — 3단계 · 주 3회 40분 코어 안정화 + 스트레칭(6주) · 좌우 지구력 비대칭 체크.',
      note: '논문들은 주로 허리 통증이 있는 배드민턴 선수나 여자 동호인을 대상으로 한 연구라 모든 선수에게 그대로 적용되지는 않아요. ' +
        '주 3회 40분 코어 안정화 + 스트레칭을 6주 병행하고, 통증 ' + paint + '/10 이하에서 진행하세요. ' + redSentence,
      source: LUMBAR_CORE_LOAD.source,
      sourceShort: LUMBAR_CORE_LOAD.sourceShort,
      stats: LUMBAR_CORE_LOAD_STATS
    };
  }

  /* ---------- 상대 시선·타구음 예측 & 반응 속도 (bm-v1.230.0) ----------
   * [ALD14] Alder, Ford, Causer & Williams (2014), Human Movement Science 37:167-179
   *   (DOI: 10.1016/j.humov.2014.07.002 · PMID: 25222127) — 국제 수준 선수 4명의 서브 동작을 시간 가림(40ms 전·접촉·40ms 후)
   *   영상으로 만들어 숙련 8명·초심 8명이 서브 위치를 예측. 숙련 54/72 vs 초심 39/72 정답.
   *   · 숙련자는 라켓·손목 고정 주시가 더 길고(1,154ms vs 968ms), 라켓·손목을 더 자주 봄.
   *   · 서브 종류의 운동학 차이는 준비 동작이 아니라 실행 국면의 팔·손목·라켓에서 나타남 → 손목·라켓각이 핵심 단서.
   * [LAN26] Lan, Shi, Gao, Zhou & Yang (2026), Behavioral Sciences 16(7):1203
   *   (DOI: 10.3390/bs16071203 · PMID: 42510324) — 66명(숙련 33·초심 33) 시각 단독 vs 타구음 단독 예측:
   *   타구음 단독 조건이 정확도는 유의하게 높지만(F = 12.69, p = 0.001) 반응 시간은 유의하게 느림(F = 150.32, p < 0.001).
   *   → 타구음은 '빠른 반응'이 아니라 방향·코스 판별 정확도를 높이는 보조 단서로 함께 사용(약 0.3초 느림).
   * [ROB21] Robertson, De Waelle, Deconinck & Lenoir (2021), Int J Sports Sci Coach
   *   (DOI: 10.1177/17479541211046910) — 엘리트 26·경쟁 15·초심 17명(58명), -200·-100ms·접촉·+100ms 오클루전:
   *   엘리트가 더 빠르고 정확, 인게임 스트로크가 서브보다 반응 빠름. → 오클루전·급수별 드릴 근거.
   * [ABE87] Abernethy & Russell (1987), Journal of Sport Psychology 9(4):326-345
   *   (DOI: 10.1123/jsp.9.4.326) — 숙련 20·초심 35명 배드민턴 영상 예측: 숙련자는 라켓뿐 아니라
   *   '플레이 암(어깨·팔꿈치·손목)'에서 미리 정보를 뽑았고, 접촉 170~85ms 전이 숙련-초심 차이가 갈리는 구간.
   * 분기: 약점·메모·훈련계획에 반응·예측·시선·타이밍·늦음·페인트·속음·리시브·서브·눈·타구음·스타트가 있으면 weak/note/plan,
   *   없어도 base 단계 기본 접힘 카드. 급수 3단계(초심~D조 / C조~B조 / A조~자강·선수부).
   *   핵심: 라켓만 보지 말고 플레이 암(어깨·팔꿈치·손목) + 라켓각 고정 주시(임팩트 100~200ms 전 단서),
   *   타구음(청각 단서) 병행 — 반응은 약 0.3초 느리지만 방향·코스 판별 정확도를 높이는 보조 단서,
   *   짧은 오클루전(40→100→200ms)·불규칙(랜덤) 피딩 점진 도입.
   * 가드: 컨디션 4 이하 또는 무릎·발목·아킬레스건·손목·어깨·팔꿈치·허리 통증이면 큰 스텝·랜덤 피딩을 줄이고
   *   제자리 시선 고정·타구음 듣기만(강도 60%, guarded). */
  var GAZE_ANTICIPATION = {
    title: '상대 시선·타구음 예측 & 반응 속도',
    guardMinutes: 6,
    cueLeadMs: [100, 200],
    auditoryLagSec: 0.3,
    occlusionMs: [40, 100, 200],
    randomFeedPct: [30, 50, 70],
    weakWords: ['반응', '예측', '시선', '타이밍', '늦음', '페인트', '속음', '리시브', '서브', '눈', '타구음', '스타트'],
    noteWords: ['반응', '예측', '시선', '타이밍', '늦음', '페인트', '속음', '리시브', '서브', '눈', '타구음', '스타트'],
    planWords: ['반응', '예측', '시선', '타이밍', '늦음', '페인트', '속음', '리시브', '서브', '눈', '타구음', '스타트'],
    painAreas: ['무릎', '발목', '아킬레스건', '손목', '어깨', '팔꿈치', '허리'],
    condGuardMax: 4,
    guardSpeedPct: 60,
    tiers: {
      low: {
        label: '초심~D조',
        sets: '10구 × 2세트',
        minutes: 10,
        line: '초심~D조는 라켓 하나만 보지 말고 상대 어깨·손목·라켓각을 한 곳에 고정 주시하고, 타구음만으로 방향 맞히기 10구 × 2세트 — 짧은 40ms 오클루전부터.',
        advice: '시선 고정 10구 × 2세트 → 타구음 방향 맞히기 10구 × 2세트 → 40ms 오클루전 10구 × 2세트.',
        cue: '초심~D조는 어깨·손목·라켓각 고정 주시 10구 × 2세트, 타구음 방향 맞히기 10구 × 2세트, 40ms 오클루전부터.',
        drills: [
          { name: '① 플레이 암 + 라켓각 고정 주시 — 임팩트 100~200ms 전 단서 찾기', sets: '10구 × 2세트',
            how: '상대가 서브·리시브를 준비할 때 라켓만 보지 말고 어깨·팔꿈치·손목과 라켓각을 함께 봅니다. 공이 라켓에 닿기 100~200ms 전에 나오는 손목 꺾임·라켓면 방향 단서를 찾아 방향을 먼저 외쳐 보세요.' },
          { name: '② 타구음 듣기 — 눈 감고 방향·길이 맞히기', sets: '10구 × 2세트',
            how: '파트너가 서브·리시브를 칠 때 눈을 감거나 벽 뒤에서 소리만 듣고 방향(왼쪽·오른쪽)과 길이(짧게·길게)를 말해 봅니다. 타구음은 시각 단서보다 반응이 약 0.3초 느리지만 방향·코스 판별 정확도를 높이는 보조 단서로 함께 씁니다.' },
          { name: '③ 짧은 오클루전 40ms — 가린 뒤 첫 발 떼기', sets: '10구 × 2세트',
            how: '파트너가 라켓을 휘두르는 순간 손이나 판으로 라켓을 40ms만 가리고, 공이 떨어질 곳을 먼저 외친 뒤 첫 발을 뗍니다. 틀려도 괜찮으니 방향부터 맞혀 보세요.' }
        ]
      },
      mid: {
        label: 'C조~B조',
        sets: '12구 × 3세트',
        minutes: 12,
        line: 'C조~B조는 플레이 암(어깨·팔꿈치·손목)과 라켓각을 함께 고정 주시해 임팩트 100~200ms 전 단서를 읽고, 타구음 병행·100ms 오클루전·랜덤 피딩 30%를 12구 × 3세트로 — 주 2~3회.',
        advice: '시선 고정 주시 12구 × 3세트 → 타구음 병행 12구 × 3세트 → 100ms 오클루전 + 랜덤 피딩 30% 12구 × 3세트.',
        cue: 'C~B조는 플레이 암 고정 주시 12구 × 3세트, 타구음 병행 12구 × 3세트, 100ms 오클루전·랜덤 피딩 30% 12구 × 3세트.',
        drills: [
          { name: '① 플레이 암 고정 주시 — 임팩트 100~200ms 전 단서', sets: '12구 × 3세트',
            how: '어깨·팔꿈치·손목과 라켓각을 함께 고정 주시하며 임팩트 100~200ms 전 단서로 방향·코스를 미리 읽습니다. 공이 아니라 상대 몸을 본다는 느낌으로 시선을 고정하세요.' },
          { name: '② 타구음 병행 — 소리 먼저 듣고 방향·코스 판별', sets: '12구 × 3세트',
            how: '시각 단서를 보며 동시에 타구음을 듣고, 이어서 눈을 감고 같은 공을 소리만으로 맞혀 봅니다. 타구음은 시각보다 반응이 약 0.3초 느리지만 방향·코스 판별 정확도를 높이는 보조 단서로 씁니다.' },
          { name: '③ 오클루전 100ms + 랜덤 피딩 30%', sets: '12구 × 3세트',
            how: '라켓을 100ms 가린 오클루전과 불규칙(랜덤) 피딩 30%를 섞습니다. 예측 가능한 멀티피드보다 불규칙 피딩에서 첫 발이 늦어지지 않는지 확인하세요.' }
        ]
      },
      high: {
        label: 'A조~자강·선수부',
        sets: '15구 × 3세트',
        minutes: 15,
        line: 'A조~자강·선수부는 인게임 스트로크와 서브를 나눠 플레이 암·라켓각 고정 주시로 100~200ms 전 단서의 방향·길이를 읽고, 타구음 정확도를 기록하며 200ms 오클루전·랜덤 피딩 50→70%를 15구 × 3세트로.',
        advice: '시선 고정·서브/인게임 구분 15구 × 3세트 → 타구음 정확도 기록 15구 × 3세트 → 200ms 오클루전 + 랜덤 피딩 50→70% 15구 × 3세트.',
        cue: 'A조~자강·선수부는 200ms 오클루전·랜덤 피딩 50→70% 15구 × 3세트, 타구음 정확도와 첫 발 시작 시간을 함께 기록.',
        drills: [
          { name: '① 플레이 암·라켓각 고정 주시 — 인게임 스트로크와 서브 구분', sets: '15구 × 3세트',
            how: '어깨·팔꿈치·손목과 라켓각을 함께 고정 주시하고, 서브보다 인게임 스트로크에서 더 빠르고 정확해지는지 확인합니다. 임팩트 100~200ms 전 단서로 방향은 물론 길이(짧게·길게)까지 예측하세요.' },
          { name: '② 타구음 단독 판별 — 방향·코스 정확도 기록', sets: '15구 × 3세트',
            how: '눈을 감고 타구음만으로 방향·코스를 판별해 정확도를 셉니다. 타구음은 시각보다 반응이 약 0.3초 느리므로 빠른 반응용이 아니라 방향·코스 판별 정확도를 높이는 보조 단서로만 씁니다.' },
          { name: '③ 오클루전 200ms + 랜덤 피딩 50→70%', sets: '15구 × 3세트',
            how: '라켓을 200ms 가린 오클루전과 불규칙(랜덤) 피딩을 50% → 70%로 늘리며, 첫 발 시작 시간과 정확도를 함께 기록하세요.' }
        ]
      }
    },
    guardDrills: {
      name: '제자리 시선 고정·타구음 듣기 (강도 60%)',
      sets: { low: '6구 × 1세트', mid: '8구 × 1세트', high: '10구 × 1세트' },
      how: '컨디션이 낮거나 관절이 아픈 날은 큰 스텝·랜덤 피딩을 줄이고 제자리에서 상대의 어깨·팔꿈치·손목·라켓각 고정 주시와 타구음 듣기만 합니다. 강도 60%로 가볍게 하고, 통증이 3/10을 넘으면 그 자리에서 멈추세요.'
    }
  };
  var GAZE_ANTICIPATION_STATS = {
    guardMinutes: GAZE_ANTICIPATION.guardMinutes,
    cueLeadMsMin: 100, cueLeadMsMax: 200, auditoryLagSec: 0.3,
    occlusionMs: 40, occlusionMsMax: 200, randomFeedPct: [30, 50, 70],
    condGuardMax: GAZE_ANTICIPATION.condGuardMax,
    guardSpeedPct: GAZE_ANTICIPATION.guardSpeedPct,
    alderN: 16, alderExpertCorrect: 54, alderNoviceCorrect: 39, alderTrials: 72,
    alderExpertFixMs: 1154, alderNoviceFixMs: 968,
    lanN: 66, lanAuditoryAccP: 0.001, lanAuditoryRtP: 0.001,
    robertsonN: 58, occlusionPoints: 4, abernethyN: 55, criticalWindowMs: [85, 170],
    minutesLow: 10, minutesMid: 12, minutesHigh: 15,
    tiers: 3, drills: 3, doiCount: 4, pmidCount: 1
  };
  GAZE_ANTICIPATION.source = 'Alder, Ford, Causer & Williams, Human Movement Science 37:167-179, 2014 ' +
    '(DOI: 10.1016/j.humov.2014.07.002, PMID: 25222127) · ' +
    'Lan, Shi, Gao, Zhou & Yang, Behavioral Sciences 16(7):1203, 2026 ' +
    '(DOI: 10.3390/bs16071203) · ' +
    'Robertson, De Waelle, Deconinck & Lenoir, International Journal of Sports Science & Coaching 2021 ' +
    '(DOI: 10.1177/17479541211046910) · ' +
    'Abernethy & Russell, Journal of Sport Psychology 9(4):326-345, 1987 ' +
    '(DOI: 10.1123/jsp.9.4.326)';
  GAZE_ANTICIPATION.sourceShort = '참고 논문 · Alder 2014 Hum Mov Sci (숙련 8·초심 8명: 숙련자는 라켓·손목 고정 주시가 더 길고 정확 — 손목·라켓각이 핵심 단서) · ' +
    'Lan 2026 Behav Sci (66명: 타구음 단독 단서가 시각 단독보다 정확하지만 반응은 약 0.3초 느림) · ' +
    'Robertson 2021 Int J Sports Sci Coach (엘리트·경쟁·초심 58명: 숙련자가 -200~-100ms 가림에서도 더 빠르고 정확, 서브보다 인게임 스트로크가 빠름) · ' +
    'Abernethy & Russell 1987 J Sport Psychol (숙련자는 라켓＋플레이 암에서 미리 정보를 뽑음, 접촉 170~85ms 전이 갈리는 구간)';

  /* 급수 → 시선·타구음 예측 단계 (low 초심~D조 / mid C조~B조 / high A조~자강·선수부) */
  function gazeAnticipationTierOf(level) {
    var tier = GRADE_TIER[gradeOf(level)];
    if (tier == null || tier < 0) return 'mid';
    if (tier <= 1) return 'low';
    if (tier <= 3) return 'mid';
    return 'high';
  }

  /* gazeAnticipationGuide(entry, profile)
   *   entry: { weakness, note, plan, done, cond, intensity, pain, todayPains }
   *   profile: { level, discipline } (급수 문자열 하나만 넘겨도 됨)
   *   → { on, level:'weak'|'note'|'plan'|'base', title, label, minutes, tier, tierLabel, guarded,
   *       why[], cue[], drills[], reason, advice, brief, short, line, guardLine, rehabLine, note,
   *       source, sourceShort, stats }
   * 약점·메모·훈련계획에 반응·예측·시선·타이밍·늦음·페인트·속음·리시브·서브·눈·타구음·스타트가 있으면 weak/note/plan,
   * 없어도 base 단계 기본 접힘 카드로 열람합니다.
   * 컨디션 4 이하 또는 무릎·발목·아킬레스건·손목·어깨·팔꿈치·허리 통증이면 큰 스텝·랜덤 피딩을 줄이고
   * 제자리 시선 고정·타구음 듣기만 합니다(guarded, 강도 60%). */
  function gazeAnticipationGuide(entry, profile) {
    entry = entry || {};
    var prof = guideProfileOf(profile);
    var tier = gazeAnticipationTierOf(prof.level);
    var t = GAZE_ANTICIPATION.tiers[tier];
    var weak = (entry.weakness || entry.weakSkills || []).filter(Boolean).map(String);
    var noteText = String(entry.note != null ? entry.note : (entry.text || ''));
    var planText = String(entry.plan != null ? entry.plan
      : (entry.trainingPlan != null ? entry.trainingPlan : (entry.trainPlan || '')));
    var cond = entry.cond == null || entry.cond === '' ? null : Number(entry.cond);
    var minutes = t.minutes;
    var pains = U.uniq((entry.pain || []).concat(entry.todayPains || []).filter(Boolean));
    var todayPains = (entry.todayPains || entry.pain || []).filter(Boolean);

    function wordIn(text, list) {
      for (var x = 0; x < list.length; x++) if (String(text).indexOf(list[x]) >= 0) return list[x];
      return '';
    }
    var weakHit = '';
    for (var i = 0; i < weak.length && !weakHit; i++) {
      var ww = wordIn(weak[i], GAZE_ANTICIPATION.weakWords);
      if (ww) weakHit = weak[i];
    }
    var word = wordIn(noteText, GAZE_ANTICIPATION.noteWords);
    var planWord = wordIn(planText, GAZE_ANTICIPATION.planWords);
    var level = weakHit ? 'weak' : (word ? 'note' : (planWord ? 'plan' : 'base'));

    var todayPain = '';
    GAZE_ANTICIPATION.painAreas.forEach(function (p) { if (!todayPain && todayPains.indexOf(p) >= 0) todayPain = p; });
    var pastPain = '';
    GAZE_ANTICIPATION.painAreas.forEach(function (p) { if (!pastPain && pains.indexOf(p) >= 0) pastPain = p; });
    var notePain = '';
    if (noteText) {
      for (var pa = 0; pa < GAZE_ANTICIPATION.painAreas.length && !notePain; pa++) {
        var area = GAZE_ANTICIPATION.painAreas[pa];
        var areaAt = noteText.indexOf(area);
        if (areaAt >= 0) {
          var around = noteText.slice(areaAt, areaAt + area.length + 6);
          if (/통증|아프|아파|아픈|뻐근|당김|당겨|쑤시|결림/.test(around)) notePain = area;
        }
      }
    }
    var painHit = todayPain || notePain || pastPain;
    var lowCond = cond != null && cond <= GAZE_ANTICIPATION.condGuardMax;
    var guarded = !!painHit || lowCond;

    var why = [];
    if (weakHit) why.push('약점 ' + weakHit);
    if (word) why.push('메모 ‘' + word + '’');
    if (planWord) why.push('훈련계획 ‘' + planWord + '’');
    if (painHit) why.push(painHit + ' 통증');
    if (lowCond) why.push('컨디션 ' + cond);

    var line = '국제 수준 선수의 서브 영상을 40ms 전·후로 가린 실험에서 숙련 선수는 초심보다 예측이 더 정확했고(72구 중 54 대 39), 라켓과 손목을 더 오래·더 자주 고정 주시했습니다. ' +
      '또 다른 실험에서는 숙련 선수가 라켓뿐 아니라 플레이 암(어깨·팔꿈치·손목)에서 미리 정보를 뽑았고, 임팩트 170~85ms 전이 숙련과 초심이 갈리는 구간이었습니다. ' +
      '배드민턴 선수 66명 연구에서는 타구음만 듣고 방향을 맞힌 쪽이 시각만 볼 때보다 정확도는 높았지만 반응은 더 느렸습니다. ' +
      '엘리트·경쟁·초심 58명을 -200·-100ms와 접촉 시점에 가려 본 연구에서는 숙련 선수가 더 빠르고 정확했고, 서브보다 인게임 스트로크가 더 빨랐습니다.';
    var cue = [
      '① 라켓만 보지 말고 상대 플레이 암(어깨·팔꿈치·손목)과 라켓각을 함께 고정 주시 — 임팩트 100~200ms 전 단서(손목 꺾임·라켓면 방향)로 방향·코스를 먼저 읽으세요.',
      '② 타구음(청각 단서)을 병행 — 소리만으로 방향·코스를 말해 보기. 타구음은 시각보다 반응이 약 0.3초 느리지만 방향·코스 판별 정확도를 높이는 보조 단서입니다.',
      '③ 짧은 오클루전(40ms → 100ms → 200ms)으로 라켓 일부만 가려 보고 첫 발 떼기 — 맞히든 틀리든 방향을 먼저 외친 뒤 움직이세요.',
      '④ 예측 가능한 멀티피드만 하지 말고 불규칙(랜덤) 피딩을 30% → 50% → 70%로 섞어 첫 발 시작이 늦어지지 않게 하세요.',
      '⑤ 첫 반응이 늦으면 첫 발보다 시선이 공으로 먼저 가는지 확인 — 시선은 상대 어깨→팔꿈치→손목→라켓각 순서로 옮기세요.',
      '⑥ 서브는 인게임 스트로크보다 반응이 늦게 나오기 쉬우니 서브 리시브만 따로 오클루전 드릴로 분리하세요.',
      tier === 'low' ? '⑦ 초심~D조는 고정 주시 → 타구음 방향 맞히기 → 40ms 오클루전 순서로 10구 × 2세트씩.'
        : tier === 'mid' ? '⑦ C조~B조는 플레이 암 고정 주시 → 타구음 병행 → 100ms 오클루전·랜덤 피딩 30%를 12구 × 3세트로.'
          : '⑦ A조~자강·선수부는 200ms 오클루전·랜덤 피딩 50→70%까지 올리고 타구음 정확도·첫 발 시작 시간을 기록하세요.',
      '⑧ 리시브·서브 약점이라면 짧은 서브와 긴 서브를 번갈아 주는 랜덤 서브 리시브로 방향을 먼저 외치고 움직이세요.'
    ];
    if (guarded) {
      cue.push('오늘은 ' + (painHit ? painHit + ' 통증' : '컨디션 ' + cond) + '이 있어 큰 스텝과 랜덤 피딩을 줄이고 제자리 시선 고정·타구음 듣기만 합니다. ' +
        '강도를 ' + GAZE_ANTICIPATION.guardSpeedPct + '%로 낮춥니다.' + (painHit ? ' ' + PAIN_RULE.stop : '') + ' 통증이 3/10을 넘으면 멈추세요.');
    }

    var drills, advice, label, guardLine, rehabLine, brief;
    if (guarded) {
      var gd = GAZE_ANTICIPATION.guardDrills;
      drills = [{ name: gd.name, sets: gd.sets[tier] || gd.sets.mid, how: gd.how }];
      minutes = GAZE_ANTICIPATION.guardMinutes;
      advice = '오늘은 ' + drills[0].name + '만 — 제자리에서 어깨·손목·라켓각 고정 주시와 타구음 듣기, 통증 3/10 넘으면 멈추기.';
      label = '가드 · 제자리 시선 고정·타구음 60% · 약 ' + minutes + '분';
      guardLine = '오늘은 ' + (painHit ? painHit + ' 통증' : '컨디션 ' + cond) + '이 있어 큰 스텝과 랜덤 피딩을 줄이고 제자리 시선 고정·타구음 듣기만 합니다. ' +
        '강도를 ' + GAZE_ANTICIPATION.guardSpeedPct + '%로 낮춥니다.' + (painHit ? ' ' + PAIN_RULE.stop : '');
      rehabLine = '시선·타구음 예측 — 오늘은 강도 ' + GAZE_ANTICIPATION.guardSpeedPct + '% 제자리 시선 고정·타구음 듣기 ' + drills[0].sets + '만.';
      brief = '시선·타구음 예측 — 강도 ' + GAZE_ANTICIPATION.guardSpeedPct + '% · 제자리 시선 고정·타구음 듣기 · ' + t.label + ' · ' + drills[0].sets + '.';
    } else {
      drills = t.drills.map(function (x) { return { name: x.name, sets: x.sets, how: x.how }; });
      advice = t.advice;
      label = '플레이 암 고정 주시·타구음 병행·오클루전 · 약 ' + minutes + '분';
      guardLine = '';
      rehabLine = '시선·타구음 예측 — ' + drills[0].name + ' ' + drills[0].sets + ' → 타구음·오클루전으로 이어 가기.';
      brief = '시선·타구음 예측 — 어깨·손목·라켓각 고정 주시(100~200ms 전 단서) + 타구음(0.3초 느림·정확도 보조) + 오클루전·랜덤 피딩 · ' + t.label + ' · ' + drills[0].sets + '.';
    }

    var trigger = level === 'weak' ? '오늘 약점으로 ‘' + weakHit + '’를 골랐어요.'
      : level === 'note' ? '오늘 메모에 ‘' + word + '’라고 적었어요.'
        : level === 'plan' ? '오늘 훈련계획에 ‘' + planWord + '’가 들어 있어요.'
          : '오늘은 시선·예측 메모가 없어 기본 예측 가이드로 보여요.';
    var reason = trigger + ' ' + line;

    return {
      on: true,
      level: level,
      title: GAZE_ANTICIPATION.title,
      label: label,
      minutes: minutes,
      tier: tier,
      tierLabel: t.label,
      guarded: guarded,
      why: why,
      cue: cue,
      drills: drills,
      reason: reason,
      advice: advice,
      brief: brief,
      short: brief,
      line: guarded
        ? '오늘은 제자리에서 어깨·손목·라켓각 고정 주시와 타구음 듣기만 가볍게 하고, 큰 스텝·랜덤 피딩은 쉬세요. 통증이 3/10을 넘으면 그 자리에서 멈춥니다.'
        : t.line,
      guardLine: guardLine,
      rehabLine: rehabLine,
      note: '논문들은 주로 실험실 영상 가림 과제와 숙련·초심 비교라 코트에서 수치가 조금 다를 수 있어요. ' +
        '라켓만 보지 말고 어깨·팔꿈치·손목·라켓각을 함께 보고, 타구음은 빠른 반응용이 아니라 방향·코스 판별을 돕는 보조 단서로 쓰세요. 무릎·발목·허리 등이 아프면 강도를 낮추고 통증이 3/10을 넘으면 멈추세요.',
      source: GAZE_ANTICIPATION.source,
      sourceShort: GAZE_ANTICIPATION.sourceShort,
      stats: GAZE_ANTICIPATION_STATS
    };
  }

  /* ---------- 점프 착지 발 각도 — 아킬레스건 부하 25% 줄이기 (bm-v1.171.0) ----------
   * [KALD22] Kaldau N.C., Nedergaard N.J., Hölmich P., Bencke J. (2022). Adjusted Landing Technique
   *   Reduces the Load on the Achilles Tendon in Badminton Players. Journal of Sports Science and Medicine
   *   21(2):224-232 (DOI: 10.52082/jssm.2022.224 · PMC9157523) — 덴마크 남자 20명(동호인 10 · 엘리트 10),
   *   3D 동작분석·힘판으로 포핸드 점프 스트로크(후위) 뒤 라켓 반대발 착지를 비교했습니다.
   *     · 습관 착지(발 정면·중립) — 다리 바깥 회전 22±21°, 아킬레스건 최대 부하 67.7±18.9 N/kg
   *     · 시저스 킥 착지(발 바깥으로 열기) — 78±10° (p < 0.001, d = 2.34),
   *       부하 50±14 N/kg (p = 0.005, d = 1.17) → 약 25% 감소. 점프 높이·앞으로 나가는 속도는 그대로.
   *     · 엘리트 10명 시저스 킥 — 발 82±4°, 부하 55.3±10.7 N/kg (동호인이 자세만 바꿔도 엘리트와 비슷해짐)
   *     · 절대 부하 5,278±1,227 N → 3,960±1,181 N (p = 0.003)
   *   → 코트에서는 '라켓 반대발 발끝을 70~80° 바깥으로 열고 1초 버티기'로만 안내하고,
   *     N/kg·p값·DOI는 stats와 맨 아래 참고 논문 한 줄에만 둡니다.
   *   주의 ① 이 각도는 '점프 스매시 뒤 착지(라켓 반대발)' 이야기입니다. 앞으로 딛는 런지 발은
   *     기존 관절 보호([WEN25] toe-out 20° 안팎) 그대로 — 카드 안에서 둘을 구분해 적습니다.
   *   주의 ② 연구는 통증·부상 이력이 없는 선수가 라켓·셔틀 없이 실험실에서 점프 동작만 한 실험이고,
   *     저자들도 '부상 위험이 실제로 줄었다'까지는 아직 확인이 필요하다고 적었습니다.
   * 발동: 점프/스매시 훈련(done 스매시·풋워크) · 아킬레스건·발목·종아리 통증(오늘/최근 일지) ·
   *       스매시·풋워크 약점 · 메모(점프·착지·시저스·아킬레스·발끝·랜딩) · 점프/스매시 고강도(강도 8+·90분+).
   * 같은 입력이면 항상 같은 결과(순수 함수). */
  var LANDING_ACHILLES = {
    title: '점프 착지 발 각도 · 아킬레스건 보호',
    label: '착지 교정 · 약 10분',
    minutes: 10,
    footOutDeg: [70, 80],       /* 코트에서 쓰는 발끝 바깥 각도 */
    holdSec: 1,                 /* 착지 후 버티기 */
    painSafeMax: 3,             /* 통증 3/10 이하에서만 연습 */
    trainDone: ['스매시', '풋워크'],
    weakWords: ['스매시', '풋워크'],
    noteWords: ['점프', '착지', '착륙', '시저스', '아킬레스', '발끝', '랜딩'],
    painAreas: ['아킬레스건', '발목', '종아리'],
    hardIntensity: 8,
    longMinutes: 90,
    /* [KALD22] 원문 수치 — 화면에는 25%·70~80°만, 나머지는 stats */
    neutralDeg: 22, neutralSd: 21,
    scissorDeg: 78, scissorSd: 10,
    eliteDeg: 82, eliteSd: 4,
    forceNeutral: 67.7, forceNeutralSd: 18.9,
    forceScissor: 50, forceScissorSd: 14,
    eliteForce: 55.3, eliteForceSd: 10.7,
    reducePct: 25,
    pValue: 0.005,
    effectD: 1.17,
    absNeutralN: 5278, absScissorN: 3960,
    recN: 10, eliteN: 10,
    source: 'Kaldau, Nedergaard, Hölmich & Bencke, Journal of Sports Science and Medicine 21(2):224-232, 2022 ' +
      '(DOI: 10.52082/jssm.2022.224)',
    sourceShort: '참고 논문 · Kaldau 2022 J Sports Sci Med (점프 스매시 착지 발 각도 — 아킬레스건 부하 25%↓)',
    tiers: {
      low: {
        label: '초심·D조·C조',
        step1: '8회 × 2세트', step2: '8개 × 2세트', step3: '6개 × 2세트',
        line: '초심·D조·C조는 점프 없이 제자리에서 발끝만 열어 착지하는 1단계부터 — 1초 멈춰 설 때 발이 안쪽으로 돌아오지 않는 것만 보세요.'
      },
      mid: {
        label: 'B조·A조',
        step1: '10회 × 3세트', step2: '10개 × 3세트', step3: '8개 × 3세트',
        line: 'B조·A조는 낮은 토스로 2단계까지 3세트 — 10개 중 몇 개에서 발이 안쪽으로 돌아왔는지 세어 두세요.'
      },
      high: {
        label: '선수부·자강',
        step1: '12회 × 3세트', step2: '12개 × 3세트', step3: '10개 × 3세트',
        line: '선수부·자강은 후위 점프 스매시로 3단계까지 — 마지막 세트는 지친 상태에서 착지 발이 정면으로 돌아오는지 보세요.'
      }
    }
  };
  var LANDING_ACHILLES_STATS = {
    minutes: LANDING_ACHILLES.minutes,
    footOutDeg: LANDING_ACHILLES.footOutDeg,
    holdSec: LANDING_ACHILLES.holdSec,
    painSafeMax: LANDING_ACHILLES.painSafeMax,
    neutralDeg: LANDING_ACHILLES.neutralDeg, neutralSd: LANDING_ACHILLES.neutralSd,
    scissorDeg: LANDING_ACHILLES.scissorDeg, scissorSd: LANDING_ACHILLES.scissorSd,
    eliteDeg: LANDING_ACHILLES.eliteDeg, eliteSd: LANDING_ACHILLES.eliteSd,
    forceNeutral: LANDING_ACHILLES.forceNeutral, forceNeutralSd: LANDING_ACHILLES.forceNeutralSd,
    forceScissor: LANDING_ACHILLES.forceScissor, forceScissorSd: LANDING_ACHILLES.forceScissorSd,
    eliteForce: LANDING_ACHILLES.eliteForce, eliteForceSd: LANDING_ACHILLES.eliteForceSd,
    reducePct: LANDING_ACHILLES.reducePct,
    pValue: LANDING_ACHILLES.pValue, effectD: LANDING_ACHILLES.effectD,
    absNeutralN: LANDING_ACHILLES.absNeutralN, absScissorN: LANDING_ACHILLES.absScissorN,
    recN: LANDING_ACHILLES.recN, eliteN: LANDING_ACHILLES.eliteN,
    tiers: 3
  };
  /* 급수 → 착지 교정 단계 (low 초심·D조·C조 / mid B조·A조 / high 선수부·자강) */
  function landingTierOf(level) {
    var tier = GRADE_TIER[gradeOf(level)];
    if (tier == null || tier < 0) return 'mid';
    return tier <= 2 ? 'low' : (tier >= 5 ? 'high' : 'mid');
  }

  /* landingGuide(painList, weakSkills, ctx)
   *   ctx: { intensity, minutes, done, note, level, todayPains, painLast }
   *   → { on, level:'pain'|'past'|'note'|'weak'|'hard'|'train', title, label, minutes, tier, tierLabel,
   *       why[], reason, steps[], cue[], advice, brief, short, rehabLine, line, note, source, sourceShort, stats }
   * 통증(아킬레스건·발목·종아리) 또는 점프/스매시 고강도면 '브레이크' 단계로,
   * 그 밖(훈련·약점·메모)은 착지 교정만 안내합니다. 조건이 없으면 꺼집니다. */
  function landingGuide(painList, weakSkills, ctx) {
    ctx = ctx || {};
    var pains = (painList || []).filter(Boolean);
    var weak = (weakSkills || []).filter(Boolean);
    var done = (ctx.done || []).filter(Boolean).map(String);
    var noteText = String(ctx.note || '');
    var intensity = ctx.intensity == null ? null : Number(ctx.intensity);
    var minutes = ctx.minutes == null ? null : Number(ctx.minutes);

    var hot = pains.filter(function (p) { return LANDING_ACHILLES.painAreas.indexOf(p) >= 0; });
    /* 오늘 직접 고른 부위인지 — 최근 일지에서 가져온 통증이면 '오늘'로 적지 않습니다 */
    var hotToday = hot.filter(function (p) {
      return ctx.todayPains == null || ctx.todayPains.indexOf(p) >= 0;
    });
    var word = '';
    for (var i = 0; i < LANDING_ACHILLES.noteWords.length; i++) {
      if (noteText.indexOf(LANDING_ACHILLES.noteWords[i]) >= 0) { word = LANDING_ACHILLES.noteWords[i]; break; }
    }
    var weakSkill = '';
    for (var j = 0; j < weak.length && !weakSkill; j++) {
      var w = String(weak[j]);
      for (var k = 0; k < LANDING_ACHILLES.weakWords.length; k++) {
        if (w.indexOf(LANDING_ACHILLES.weakWords[k]) >= 0) { weakSkill = w; break; }
      }
    }
    var trainWord = '';
    for (var d = 0; d < done.length && !trainWord; d++) {
      for (var e = 0; e < LANDING_ACHILLES.trainDone.length; e++) {
        if (done[d].indexOf(LANDING_ACHILLES.trainDone[e]) >= 0) { trainWord = LANDING_ACHILLES.trainDone[e]; break; }
      }
    }
    var hardDay = intensity != null && intensity >= LANDING_ACHILLES.hardIntensity;
    var longDay = minutes != null && minutes >= LANDING_ACHILLES.longMinutes;
    var hardJump = !!trainWord && (hardDay || longDay);

    var on = !!hot.length || !!word || !!weakSkill || !!hardJump || !!trainWord;
    var level = '';
    if (hotToday.length) level = 'pain';
    else if (hot.length) level = 'past';
    else if (word) level = 'note';
    else if (weakSkill) level = 'weak';
    else if (hardJump) level = 'hard';
    else if (trainWord) level = 'train';

    var tier = landingTierOf(ctx.level);
    var t = LANDING_ACHILLES.tiers[tier];
    var deg = LANDING_ACHILLES.footOutDeg[0] + '~' + LANDING_ACHILLES.footOutDeg[1] + '도';

    if (!on) {
      /* 꺼진 날은 화면에 아무 문장도 남기지 않습니다(기존 화면 그대로) */
      return {
        on: false, level: '', title: '', label: '', minutes: 0, tier: tier, tierLabel: t.label,
        why: [], reason: '', steps: [], cue: [], advice: '', brief: '', short: '', rehabLine: '', line: '',
        note: '', source: '', sourceShort: '', stats: LANDING_ACHILLES_STATS
      };
    }

    var why = [];
    if (hotToday.length) why.push('오늘 ' + hotToday.join('·') + ' 통증');
    else if (hot.length) why.push('최근 일지 ' + hot.join('·') + ' 통증');
    if (word) why.push('메모 ‘' + word + '’');
    if (weakSkill) why.push(weakSkill + ' 약점');
    if (trainWord) why.push('점프·' + trainWord + ' 훈련');
    if (hardJump && longDay) why.push(minutes + '분');
    else if (hardJump && hardDay) why.push('강도 ' + intensity);

    /* 왜 발끝인지 — 코트 말로 (논문 용어·N/kg 없음) */
    var base = '포핸드 점프 스트로크 뒤 발을 정면으로 딛으면 아킬레스건에 걸리는 힘이 커져요. ' +
      '같은 점프라도 라켓 반대발을 바깥으로 열어 딛는 시저스 킥 착지로 바꾸면 아킬레스건에 걸리는 힘이 25%쯤 줄고, 점프 높이와 앞으로 나가는 속도는 그대로였습니다(동호인 10명 실측).';

    var reason = '';
    if (level === 'pain') {
      reason = '오늘 ' + hotToday.join('·') + '을 아픈 부위로 남겼어요. ' + PAIN_RULE.stop + ' ' + base +
        ' 통증이 ' + LANDING_ACHILLES.painSafeMax + '/10 이하로 내려온 뒤에 아래 착지 연습을 시작하세요.';
    } else if (level === 'past') {
      reason = painRecentLine(hot, ctx.painLast && ctx.painLast[hot[0]]) + ' ' + base +
        ' 오늘 그 부위가 ' + LANDING_ACHILLES.painSafeMax + '/10 이하로 괜찮다면 착지 연습으로 확인하세요.';
    } else if (level === 'note') {
      reason = '오늘 메모에 ‘' + word + '’라고 적었어요. ' + base +
        ' 오늘은 점프 뒤에 발끝이 어디를 향하는지 한 번만 확인해 보세요.';
    } else if (level === 'weak') {
      reason = '오늘 ' + withJosa(weakSkill, '을', '를') + ' 약점으로 골랐어요. ' + base +
        (weakSkill.indexOf('풋워크') >= 0
          ? ' 착지에서 발이 바깥으로 열려야 다음 발이 바로 나가서, 풋워크가 늦는 것도 여기서 갈리는 경우가 많아요.'
          : ' 스매시를 더 세게 치기 전에, 착지에서 발이 열려 다음 동작으로 바로 이어지는 게 먼저예요.');
    } else if (level === 'hard') {
      reason = '오늘 점프·' + trainWord + '를 ' +
        (hardDay ? '강도 ' + intensity + '로' : minutes + '분 하면서') + ' 지친 상태까지 몰아붙였어요. ' + base +
        ' 지친 끝에 착지가 정면으로 돌아오면 아킬레스건에 그만큼 부담이 몰리니, 마지막 세트일수록 발끝을 보세요.';
    } else {
      reason = '오늘 ' + trainWord + ' 훈련을 했어요. ' + base +
        (trainWord === '풋워크'
          ? ' 코트 마치기 전 10분만 착지 연습을 넣어 두면 다음 발이 더 빨리 나갑니다.'
          : ' 코트 마치기 전 10분만 착지 연습을 넣어 두면 다음 점프 스매시 날이 편해집니다.');
    }

    /* 코트에서 바로 쓰는 포인트 — 켜진 이유와 상관없이 같은 3가지를 짚습니다 */
    var cue = [
      '점프 스매시 뒤 내려올 때 라켓 반대발 발끝을 몸이 가는 방향에서 바깥으로 ' + deg + ' 열어 딛으세요. 발바닥 전체로 소리를 죽이며 내려앉고, 무릎은 발끝과 같은 방향으로.',
      '공을 치면서 상체를 한 번 돌려 주면 착지 발이 저절로 바깥으로 열립니다 — 연구에서도 이 상체 회전이 착지 발 각도를 만들어 준다고 짚었어요. 몸을 뒤로 젖히며 버티면 발이 정면으로 돌아옵니다.',
      '착지한 자리에서 ' + LANDING_ACHILLES.holdSec + '초 멈춰 서 보세요. 발이 안쪽으로 돌아오거나 발목이 안으로 꺾이면 지금 습관이 그대로 나온 것이에요.',
      '이 ' + deg + '는 점프 스매시 뒤 착지(라켓 반대발) 이야기예요. 앞으로 딛는 런지 발은 관절 보호 카드처럼 몸이 가는 방향~조금 바깥(20도 안팎)으로 — 런지 발을 ' + deg + ' 열라는 뜻은 아닙니다.',
      '아킬레스건·발목이 아픈 날은 점프 스매시를 빼고 맨몸 1단계(제자리 착지)만, 통증 ' +
        LANDING_ACHILLES.painSafeMax + '/10 이하에서 하세요.'
    ];

    var steps = [
      {
        name: '① 맨몸 제자리 시저스 킥 착지 — 발끝 바깥 ' + deg,
        sets: t.step1,
        how: '공 없이 제자리에서 점프 스매시처럼 팔을 휘두르며 가볍게 뛰었다가 라켓 반대발로 착지합니다. 내려오기 전에 발끝을 ' + deg +
          ' 열어 두고 발바닥 전체로 내려앉아 ' + LANDING_ACHILLES.holdSec + '초 멈춰 서기. 발이 안쪽으로 돌아오면 그 동작은 세지 말고 다시 — ' + t.step1 + '.'
      },
      {
        name: '② 낮은 셔틀 토스 후 시저스 킥 착지 + ' + LANDING_ACHILLES.holdSec + '초 정지',
        sets: t.step2,
        how: '파트너가 낮게 올려 주는 공을 후위에서 점프 스매시로 치고, ①과 같은 방법으로 착지해 ' + LANDING_ACHILLES.holdSec +
          '초 정지합니다. 정지가 흔들리면 그 공은 다시 — ' + t.step2 + '.'
      },
      {
        name: '③ 후위 클리어·스매시로 이어 붙이기',
        sets: t.step3,
        how: '착지 후 ' + LANDING_ACHILLES.holdSec + '초 정지에서 바로 스플릿 스텝 → 첫발까지 붙입니다. 마지막 5개는 지친 상태에서 — 피곤할수록 착지 발이 정면으로 돌아오는지 보세요. ' + t.step3 + '.'
      }
    ];

    var brake = level === 'pain' || level === 'past' || level === 'hard';
    var advice = brake
      ? '오늘은 점프 스매시 개수를 절반으로 줄이고, 착지는 발바닥 전체로 소리를 죽여 내려앉으세요. 착지에서 발목이 안쪽으로 꺾이거나 아프면 그 세트에서 끝내세요. ' + t.step2 + '부터.'
      : '점프 스매시 개수는 그대로 두고, 착지에서 ' + deg + ' 열기 → ' + LANDING_ACHILLES.holdSec +
        '초 정지 하나만 확인하세요. 단계별로 ' + t.step1 + ' → ' + t.step2 + ' → ' + t.step3 + '.';

    var brief = '';
    if (brake) {
      brief = '점프 착지 — 라켓 반대발 발끝을 ' + deg + ' 열고 ' + LANDING_ACHILLES.holdSec + '초 정지하면 아킬레스건 부하가 25% 줄어요. 오늘은 점프 스매시 절반으로.';
    } else if (level === 'note') {
      brief = '점프 착지 — 「' + withJosa(word, '」이', '」가') + ' 남은 날은 착지 발끝 ' + deg + ' → ' + LANDING_ACHILLES.holdSec + '초 정지로 확인하세요.';
    } else {
      brief = '점프 착지 — 착지 발끝을 ' + deg + ' 열고 ' + LANDING_ACHILLES.holdSec + '초 정지(' + t.label + ' ' + t.step1 + ').';
    }

    return {
      on: true,
      level: level,
      title: LANDING_ACHILLES.title,
      label: LANDING_ACHILLES.label,
      minutes: LANDING_ACHILLES.minutes,
      tier: tier,
      tierLabel: t.label,
      brake: brake,
      why: why,
      reason: reason,
      steps: steps,
      cue: cue,
      advice: advice,
      brief: brief,
      short: '착지에서 라켓 반대발 발끝을 ' + deg + ' 바깥으로 열고 ' + LANDING_ACHILLES.holdSec + '초 정지 — 아킬레스건 부하를 25% 줄이는 방법이에요.',
      line: t.line,
      /* 맞춤처방(회복)에 한 줄로 들어가는 문장 */
      rehabLine: '점프 착지 — 라켓 반대발 발끝 ' + deg + ' 열고 ' + LANDING_ACHILLES.holdSec + '초 정지(' + t.label + ' ' + t.step2 + ').',
      note: '이 연구는 통증·부상 이력이 없는 동호인·엘리트 20명이 실험실에서 라켓 없이 점프 동작만 한 실험이에요. ' +
        '자세를 바꾸면 부하가 줄어드는 것까지 확인됐고, 부상이 실제로 줄어드는지는 더 확인이 필요합니다. ' +
        '통증이 3일 넘게 이어지거나 아침에 발뒤꿈치가 뻣뻣하면 진료를 먼저 받으세요.',
      source: LANDING_ACHILLES.source,
      sourceShort: LANDING_ACHILLES.sourceShort,
      stats: LANDING_ACHILLES_STATS
    };
  }

  /* ---------- 리시브 첫발 0.18초 · 방향 먼저 읽기 (bm-v1.162.0) ----------
   * [ROB20] Roberts J.W., Keen B., Kawycz S. (2020), J Sports Med Phys Fitness
   *   (DOI: 10.23736/s0022-4707.19.09540-9) — 실제 경기(naturalistic match-play)의 서브 리시브 분석.
   *   숙련 8명·미숙련 8명이 정규 경기를 치를 때 리턴오브서브 10개씩을 프레임 단위로 떠서
   *   '첫 반응이 시작된 시점'과 '첫 반응 선택이 맞았는지'를 쟀습니다.
   *   첫 발이 움직이기 시작한 중앙값은 숙련 184ms(약 0.18초) · 미숙련 322ms로 두 배 가까이 차이났고,
   *   첫 반응의 정확도도 숙련 10개 중 9개 · 미숙련 6개였습니다.
   *   → 앱은 '상대 라켓이 셔틀에 닿은 순간부터 0.18초 안에 첫 발'을 목표로 잡고,
   *     방향을 먼저 읽는 연습(10개 중 9개)과 반대 방향으로 와도 발을 바꿔 딛는 전환을 드릴로 줍니다.
   *     (원문은 '첫 반응 선택'을 쟀으므로, 앱의 좌우 방향 판독·역동작 전환 문구는 그 측정을
   *      코트 연습으로 옮긴 코칭 적용값입니다 — 논문 수치와 분리해 적습니다.)
   * [DING24] Ding C., Soh K.G., Sun H., Roslan S., Cao S., Zhao Y. (2024),
   *   BMC Sports Sci Med Rehabil 16:179 (DOI: 10.1186/s13102-024-00963-w) — 라켓 종목 정신적 피로 고찰.
   *   지각-인지 수행(반응시간·정확도)은 정신적 피로에서 먼저 떨어지고, 점프 같은 신체 수행은
   *   연구마다 달랐습니다. 배드민턴 대상 연구에서는 시각-운동 반응이 약 7% 느려졌습니다([CUTSEM19]).
   *   → 컨디션·집중이 떨어진 날은 '짧은 호흡 + 방향 미리 정하기'로 반응을 대신 받칩니다.
   */
  var SERVE_RETURN = {
    title: '리시브 첫발 0.18초',
    label: '실전 드릴 · 약 9분',
    minutes: 9,
    skilledMs: 184,        /* [ROB20] 숙련 첫 발 개시(중앙값) */
    unskilledMs: 322,      /* [ROB20] 미숙련 첫 발 개시(중앙값) */
    targetMs: 180,         /* 코칭 목표 — 숙련 184ms를 0.18초로 */
    trials: 10,            /* [ROB20] 선수당 리시브 10개 */
    skilledHits: 9,        /* [ROB20] 숙련 첫 반응 정확도(10개 중) */
    unskilledHits: 6,      /* [ROB20] 미숙련 첫 반응 정확도(10개 중) */
    skilledN: 8, unskilledN: 8,
    respPct: 7,            /* [CUTSEM19] 정신적 피로 시 시각-운동 반응 지연 */
    skillWords: ['서브', '리시브'],
    driveWords: ['드라이브'],
    noteWords: ['리시브', '서브', '첫발', '첫 발', '방향'],
    matchGames: 2,         /* 최근 경기 2경기 이상 */
    matchRate: 50,         /* 그 승률이 50% 미만이면 리시브부터 */
    source: 'Roberts, Keen & Kawycz, J Sports Med Phys Fitness, 2020 (DOI 10.23736/s0022-4707.19.09540-9) · ' +
      'Ding et al., BMC Sports Sci Med Rehabil 16:179, 2024 (DOI 10.1186/s13102-024-00963-w) · ' +
      'Van Cutsem et al., Psychol Sport Exerc 45:101579, 2019 (DOI 10.1016/j.psychsport.2019.101579)',
    sourceShort: '참고 논문 · Roberts 2020 J Sports Med Phys Fitness (리시브 첫 발 0.18초) · Ding 2024 BMC SSMR',
    tiers: {
      low: {
        label: '초심~D조', drill: '서브 리시브 첫발', sets: '8개 × 2세트',
        how: '파트너가 서브를 넣고, 라켓이 셔틀에 닿는 순간 첫 발을 딛습니다. 방향을 크게 내딛지 말고 작은 한 발로 방향만 정한 뒤 두 번째 발로 나가세요. 8개씩 2세트.'
      },
      mid: {
        label: 'C~B조', drill: '방향 먼저 읽기 리시브', sets: '10개 × 3세트',
        how: '파트너가 몸쪽·직선·대각을 섞어 서브합니다. 셔틀을 보고 뛰지 말고 라켓 면을 먼저 보고 첫 발 방향을 정하세요. 10개 중 몇 개를 먼저 읽었는지 세고, 3세트 안에 7개 이상 맞히기.'
      },
      high: {
        label: 'A~자강', drill: '역동작 전환 리시브', sets: '12개 × 3세트',
        how: '파트너가 반대 방향으로 자주 꺾어 서브합니다. 첫 발을 딛다가 방향이 반대로 와도 발을 바꿔 딛고 나가기. 마지막 세트는 지친 상태에서 10개 중 9개를 넘기는지 확인하세요.'
      }
    }
  };
  var SERVE_RETURN_STATS = {
    minutes: SERVE_RETURN.minutes,
    skilledMs: SERVE_RETURN.skilledMs,
    unskilledMs: SERVE_RETURN.unskilledMs,
    targetMs: SERVE_RETURN.targetMs,
    trials: SERVE_RETURN.trials,
    skilledHits: SERVE_RETURN.skilledHits,
    unskilledHits: SERVE_RETURN.unskilledHits,
    skilledN: SERVE_RETURN.skilledN, unskilledN: SERVE_RETURN.unskilledN,
    respPct: SERVE_RETURN.respPct
  };
  /* 급수 → 리시브 단계 (low 초심~D조 / mid C~B조 / high A조~자강) */
  function serveTierOf(level) {
    var tier = GRADE_TIER[gradeOf(level)];
    if (tier == null || tier < 0) return 'mid';
    return tier <= 1 ? 'low' : (tier >= 4 ? 'high' : 'mid');
  }

  /* serveReturnGuide(painList, weakSkills, ctx)
   *   ctx: { games, rate, cond, mental, note, level }
   *   → { on, level:'skill'|'match'|'note', title, label, minutes, tier, tierLabel,
   *       cue[], drills[], reason, advice, brief, rehabLine, note, source, sourceShort, stats }
   * 리시브는 점수가 시작되는 자리라, '서브·리시브·드라이브' 약점이나
   * 최근 경기 흐름이 좋지 않은 날(경기 분석)에 켜집니다.
   * 같은 입력이면 항상 같은 결과 (순수 함수). */
  function serveReturnGuide(painList, weakSkills, ctx) {
    ctx = ctx || {};
    var weak = (weakSkills || []).filter(Boolean);
    var noteText = String(ctx.note || '');
    var games = ctx.games == null ? null : Number(ctx.games);
    var rate = ctx.rate == null ? null : Number(ctx.rate);
    var mental = !!ctx.mental;

    var skill = '';
    for (var i = 0; i < weak.length && !skill; i++) {
      var w = String(weak[i]);
      for (var a = 0; a < SERVE_RETURN.skillWords.length; a++) {
        if (w.indexOf(SERVE_RETURN.skillWords[a]) >= 0) { skill = w; break; }
      }
    }
    var drive = false;
    if (!skill) {
      for (var j = 0; j < weak.length && !drive; j++) {
        for (var b = 0; b < SERVE_RETURN.driveWords.length; b++) {
          if (String(weak[j]).indexOf(SERVE_RETURN.driveWords[b]) >= 0) { drive = true; break; }
        }
      }
    }
    var word = '';
    for (var k = 0; k < SERVE_RETURN.noteWords.length; k++) {
      if (noteText.indexOf(SERVE_RETURN.noteWords[k]) >= 0) { word = SERVE_RETURN.noteWords[k]; break; }
    }
    var weakMatch = games != null && games >= SERVE_RETURN.matchGames &&
      (rate == null || rate < SERVE_RETURN.matchRate);

    var on = !!skill || drive || !!word || weakMatch;
    var level = '';
    if (skill) level = 'skill';
    else if (drive) level = 'drive';
    else if (word) level = 'note';
    else if (weakMatch) level = 'match';

    var tier = serveTierOf(ctx.level);
    var t = SERVE_RETURN.tiers[tier];

    if (!on) {
      return {
        on: false, level: '', title: '', label: '', minutes: 0, tier: tier, tierLabel: t.label,
        cue: [], drills: [], reason: '', advice: '', brief: '', rehabLine: '', note: '',
        source: '', sourceShort: '', stats: SERVE_RETURN_STATS
      };
    }

    /* 코트에서 바로 쓰는 포인트 — 셔틀이 아니라 상대 라켓을 봅니다 */
    var cue = [
      '셔틀이 아니라 상대 라켓을 봅니다 — 라켓이 셔틀에 닿는 순간이 첫 발의 출발 신호예요. 실제 경기를 프레임으로 뜬 연구에서 숙련 선수는 그 순간부터 0.18초 만에 첫 발이 떨어졌습니다.',
      '첫 발은 방향만 정하는 작은 한 발 — 크게 내딛으면 두 번째 발이 늦어 리시브가 몸에 붙습니다.',
      '방향이 반대로 와도 발을 바꿔 딛기 — 이 전환이 되면 상대가 코스를 바꿔도 늦지 않아요.',
      '잘 친 개수보다 방향을 먼저 읽은 개수를 세세요 — 10개 중 9개까지가 숙련 선수의 기준이었습니다.'
    ];
    if (mental) {
      cue.push('머리가 지친 날은 반응이 먼저 늦어져요 — 서브를 받기 전 60초 눈을 감고 숨을 길게 내쉬며 다음 2~3개 구질만 미리 정해 두세요.');
    }

    var reason = '';
    if (level === 'skill') {
      reason = '오늘 ' + skill + '를 약점으로 골랐어요. 리시브는 발이 느려서 놓치는 게 아니라 방향을 늦게 읽어서 놓치는 경우가 많습니다. ' +
        '상대 라켓이 셔틀에 닿는 순간을 신호로 삼아 첫 발을 0.18초 안에 떼는 연습을 하면, 셔틀을 보고 나서도 한 걸음 늦는 일이 줄어요.';
    } else if (level === 'drive') {
      reason = '오늘 드라이브를 약점으로 골랐어요. 드라이브는 상대 서브·리시브에서 바로 이어지는 샷이라 첫 발이 늦으면 팔로만 받게 됩니다. ' +
        '방향을 먼저 읽고 첫 발을 떼면 드라이브 자세가 몸 앞에서 만들어져요.';
    } else if (level === 'note') {
      reason = '메모에 ‘' + word + '’ 이야기가 있어요. 리시브에서 첫 발이 늦으면 공을 봐 놓고도 손만 뻗게 됩니다. ' +
        '상대 라켓이 셔틀에 닿는 순간을 신호로 첫 발을 0.18초 안에 떼는 연습부터 하세요.';
    } else {
      reason = '최근 경기에서 이긴 경기가 적었어요. 배드민턴 점수는 리시브에서 시작되는데, 리시브가 흔들리면 첫 3점을 내주고 시작합니다. ' +
        '오늘은 경기 대신 리시브 첫발만 따로 떼어 10개씩 세어 보세요.';
    }

    var advice = '';
    if (level === 'skill' || level === 'drive' || level === 'note') {
      advice = '상대 라켓이 셔틀에 닿는 순간 첫 발 — 0.18초를 목표로 ' + t.drill + ' ' + t.sets + '. 첫 발은 방향만 정하는 작은 한 발.';
    } else {
      advice = '경기 전 리시브만 ' + t.drill + ' ' + t.sets + ' — 방향을 먼저 읽은 개수를 세면서 몸을 깨우세요.';
    }
    if (mental) advice += ' 머리가 지친 날은 방향을 미리 정해 두면 반응이 느려도 늦지 않아요.';

    var brief = '리시브 — 상대 라켓이 셔틀에 닿는 순간부터 0.18초 안에 첫 발. ' + t.drill + ' ' + t.sets + '.';

    return {
      on: true,
      level: level,
      /* 2026-12-24 06:00 점검 — 처방(care)이 오늘 고른 약점(todayWeak)으로 켜졌는지 가릴 수 있게
       * 맞은 약점 이름을 함께 남깁니다(why 배열이 없는 가이드라 이 필드로 판단). */
      weakHit: skill || (drive ? '드라이브' : ''),
      title: SERVE_RETURN.title,
      label: SERVE_RETURN.label,
      minutes: SERVE_RETURN.minutes,
      tier: tier,
      tierLabel: t.label,
      cue: cue,
      drills: [{ name: t.drill, sets: t.sets, how: t.how }],
      reason: reason,
      advice: advice,
      brief: brief,
      rehabLine: '리시브 — 상대 라켓이 셔틀에 닿으면 0.18초 안에 첫 발(' + t.drill + ' ' + t.sets + ').',
      note: '첫 발을 크게 내딛지 말고 방향만 정하는 작은 한 발로 — 그다음 두 번째 발로 나가야 리시브가 몸 앞에서 잡혀요. 방향이 반대로 와도 발을 바꿔 딛는 연습까지 붙이세요.',
      source: SERVE_RETURN.source,
      sourceShort: SERVE_RETURN.sourceShort,
      stats: SERVE_RETURN_STATS
    };
  }

  /* ---------- 어깨 안쪽 회전(GIRD) & 감속 보호 — 주 2회 4주 프로그램 (bm-v1.162.0) ----------
   * [GUER23] Guermont, Mittelheisser, Reboursière, Gauthier & Drigny (2023), Phys Ther Sport 61:149-155
   *   (DOI 10.1016/j.ptsp.2023.04.002) — 엘리트 19명(19.4±4.8세)을 38주 추적.
   *   42%가 주로 쓰는 어깨에 주요 부상을 겪었고, 사전 검사에서 두 가지가 예측 인자였습니다.
   *   ① GIRD(주로 쓰는 쪽 어깨가 반대쪽보다 안으로 덜 돌아가는 각도)가 14°를 넘으면 OR 36.14
   *   ② 240°/s에서 잰 바깥으로 돌리는 힘의 감속 비율(FR240)이 0.69 미만이면 OR 28.0
   *   → 이미 '오늘 어깨 브레이크'(bm-v1.143.0)가 통증·강도·머리 위 샷에 반응해 그날 3동작을 주고,
   *     ARM_RISK(bm-v1.129.0)는 팔꿈치·손목 과사용을 봅니다. 이 카드는 겹치지 않게
   *     '각도를 재는 법 + 편심(천천히 내리기) 감속을 4주로 올리는 순서 + 다시 재는 시점'만 맡습니다.
   *     스트레칭은 어깨 브레이크와 같은 동작이므로 '한 번만'이라고 밝혀 두 번 시키지 않습니다.
   * 화면 문구는 코트 말로, 논문 수치(14°·0.69·OR)는 stats와 참고 논문 한 줄에만 둡니다.
   */
  var GIRD_DECEL = {
    title: '어깨 안쪽 회전 & 감속 프로그램',
    label: '주 2회 · 4주',
    minutes: 12,
    girdDeg: 14,            /* [GUER23] GIRD > 14° */
    fr240: 0.69,            /* [GUER23] FR240 < 0.69 */
    recheckWeeks: 2,        /* 각도는 2주마다 재기 */
    hardIntensity: 8,       /* 강도 10점 중 8 이상 */
    longMinutes: 90,        /* 90분 이상 */
    stopPain: 3,            /* 통증 3/10 넘으면 그날은 중단 */
    overhead: ['스매시', '클리어', '드라이브', '오버헤드'],
    words: ['어깨', '결림', '묵직', '뻐근'],
    weeks: [
      { week: '1~2주', dose: '3초에 걸쳐 천천히 내리기 12회 × 2세트' },
      { week: '3~4주', dose: '4초에 걸쳐 내리기 10회 × 3세트' },
      { week: '5~6주', dose: '5초에 걸쳐 내리기 8회 × 3세트 + 옆으로 누워 풀기 매일' }
    ],
    source: 'Guermont et al., Phys Ther Sport 61:149-155, 2023 (DOI 10.1016/j.ptsp.2023.04.002)',
    sourceShort: '참고 논문 · Guermont 2023 Phys Ther Sport (엘리트 38주 추적 · 어깨 안쪽 회전·감속 비율)',
    tiers: {
      low: { label: '초심~D조', tool: '가벼운 밴드', dose: '8회 × 2세트' },
      mid: { label: 'C~B조', tool: '밴드', dose: '12회 × 2세트' },
      high: { label: 'A~자강', tool: '밴드 또는 1~2kg 아령', dose: '12회 × 3세트' }
    }
  };
  var GIRD_DECEL_STATS = {
    minutes: GIRD_DECEL.minutes,
    girdDeg: GIRD_DECEL.girdDeg,
    girdOR: SHOULDER_RISK.girdOR,
    fr240: GIRD_DECEL.fr240,
    fr240OR: SHOULDER_RISK.fr240OR,
    recheckWeeks: GIRD_DECEL.recheckWeeks,
    hardIntensity: GIRD_DECEL.hardIntensity,
    longMinutes: GIRD_DECEL.longMinutes,
    stopPain: GIRD_DECEL.stopPain,
    eliteN: SHOULDER_RISK.eliteN,
    followWeeks: SHOULDER_RISK.followWeeks,
    eliteInjuryPct: SHOULDER_RISK.eliteInjuryPct,
    weeks: GIRD_DECEL.weeks.length
  };

  /* girdDecelGuide(painList, weakSkills, ctx)
   *   ctx: { intensity, minutes, note, level, todayPains, painLast, brakeOn }
   *   → { on, level:'pain'|'past'|'load'|'note', title, label, minutes, tier, tierLabel,
   *       reason, items[], weeks[], measure[], advice, brief, stretchLine, rehabLine, note,
   *       source, sourceShort, stats } */
  function girdDecelGuide(painList, weakSkills, ctx) {
    ctx = ctx || {};
    var pains = (painList || []).filter(Boolean);
    var weak = (weakSkills || []).filter(Boolean);
    var intensity = ctx.intensity == null ? null : Number(ctx.intensity);
    var minutes = ctx.minutes == null ? null : Number(ctx.minutes);
    var noteText = String(ctx.note || '');

    var shoulderPain = pains.indexOf('어깨') >= 0;
    var shoulderToday = shoulderPain && (ctx.todayPains == null || ctx.todayPains.indexOf('어깨') >= 0);
    var overhead = '';
    for (var i = 0; i < weak.length && !overhead; i++) {
      for (var a = 0; a < GIRD_DECEL.overhead.length; a++) {
        if (String(weak[i]).indexOf(GIRD_DECEL.overhead[a]) >= 0) { overhead = String(weak[i]); break; }
      }
    }
    var hardDay = intensity != null && intensity >= GIRD_DECEL.hardIntensity;
    var longDay = minutes != null && minutes >= GIRD_DECEL.longMinutes;
    var word = '';
    for (var k = 0; k < GIRD_DECEL.words.length; k++) {
      if (noteText.indexOf(GIRD_DECEL.words[k]) >= 0) { word = GIRD_DECEL.words[k]; break; }
    }

    var on = shoulderPain || !!word || (!!overhead && (hardDay || longDay));
    var level = '';
    if (shoulderToday) level = 'pain';
    else if (shoulderPain) level = 'past';
    else if (word) level = 'note';
    else if (overhead) level = 'load';

    var tier = brakeTierOf(ctx.level);
    var t = GIRD_DECEL.tiers[tier];

    if (!on) {
      return {
        on: false, level: '', title: '', label: '', minutes: 0, tier: tier, tierLabel: t.label,
        reason: '', items: [], weeks: [], measure: [], advice: '', brief: '',
        stretchLine: '', rehabLine: '', note: '', source: '', sourceShort: '', stats: GIRD_DECEL_STATS
      };
    }

    var base = '스매시를 친 뒤 라켓이 앞으로 넘어가지 않게 천천히 멈춰 세우는 힘은 어깨 뒤쪽 근육이에요. ' +
      '뒤쪽이 굳어 팔이 안으로 도는 폭이 줄거나, 그 감속 힘이 약하면 머리 위로 치는 날 어깨 앞·뒤가 뻐근해지고 결국 부상으로 이어집니다.';

    var reason = '';
    if (level === 'pain') {
      reason = '오늘 어깨를 아픈 부위로 남겼어요. ' + base + ' 이 카드는 오늘의 어깨 브레이크와 달리 \'각도를 재고 감속 힘을 4주로 올리는 순서\'만 다룹니다.';
    } else if (level === 'past') {
      reason = painRecentLine(['어깨'], ctx.painLast && ctx.painLast['어깨']) + ' ' + base;
    } else if (level === 'note') {
      reason = '오늘 메모에 ‘' + word + '’이라고 적었어요. ' + base + ' 묵직함이 남은 날은 감속 연습의 무게를 한 단계 낮춰서 하세요.';
    } else {
      reason = '오늘 ' + overhead + '처럼 머리 위로 치는 샷을 많이 치는 날이에요. ' + base +
        ' 스매시를 몰아친 주는 각도를 재고 감속 연습을 주 2회로 올려 두면 다음 주가 편해져요.';
    }

    /* 오늘·이번 주에 할 세 가지 — 같은 스트레칭은 어깨 브레이크와 "한 번만" */
    var items = [
      {
        name: '어깨 안쪽 회전 각도 재기 (' + GIRD_DECEL.recheckWeeks + '주마다)',
        how: '바닥에 누워 어깨를 90도로 벌리고 팔꿈치를 90도로 굽힌 뒤, 반대 손으로 손목을 바닥 쪽으로 천천히 눌러 몇 도까지 내려가는지 봅니다. 주로 치는 쪽이 반대보다 눈에 띄게 덜 내려가면(차이 14도 이상) 뒤쪽이 굳은 신호예요. 폰 각도기 앱으로 재면 숫자로 남길 수 있어요.'
      },
      {
        name: '벽 감속 ' + t.dose + ' (' + t.tool + ')',
        how: t.tool + '를 잡고 팔꿈치를 몸에 붙인 채 어깨 바깥으로 돌렸다가, 3초에 걸쳐 천천히 되돌아오기 — 힘을 쓰는 건 돌아오는 쪽이 아니라 \'버티며 내리는\' 쪽이에요. 아프면 각도를 줄이고 통증 ' + GIRD_DECEL.stopPain + '/10을 넘으면 그날은 멈춥니다.'
      },
      {
        name: '옆으로 누워 뒤쪽 어깨 풀기 (30초 × 3, 주 5일)',
        how: '옆으로 누워 어깨를 90도로 들고 반대 손으로 손목을 바닥 쪽으로 살짝 눌러 30초 — 굳은 뒤쪽을 풀어 안으로 도는 폭을 되찾는 동작이에요.'
      }
    ];

    var advice = '';
    if (level === 'pain') {
      advice = '오늘은 스매시·클리어 개수를 절반으로. 감속 연습은 가벼운 밴드로 8회부터, 통증 3/10을 넘으면 그 세트에서 끝내세요.';
    } else if (level === 'load') {
      advice = '오늘은 코트 뒤 감속 연습 ' + t.dose + ' 한 번이면 충분해요. 스매시를 많이 친 다음 날은 세트를 하나 줄이세요.';
    } else {
      advice = '이번 주 두 번, 코트 뒤에 ' + t.dose + ' — 세트 사이 60초 쉬고, 마지막에도 3초를 세는지 확인하세요.';
    }

    var brief = '어깨 — 안으로 도는 폭을 재고(2주마다) 감속 내리기 ' + t.dose + '. 스매시를 많이 친 주는 주 2회.';

    return {
      on: true,
      level: level,
      title: GIRD_DECEL.title,
      label: GIRD_DECEL.label,
      minutes: GIRD_DECEL.minutes,
      tier: tier,
      tierLabel: t.label,
      reason: reason,
      items: items,
      weeks: GIRD_DECEL.weeks.map(function (w) { return { week: w.week, dose: w.dose }; }),
      measure: [
        '주로 치는 쪽과 반대쪽을 같은 자세로 재서 차이를 적어 두세요 — 누가 봐도 비교되게 숫자로 남기는 게 핵심이에요.',
        '스매시를 많이 친 주가 끝나면 다시 재기 — 차이가 줄면 프로그램이 듣고 있다는 뜻이에요.',
        '체력 측정 때 코치에게 감속 힘(빠르게 돌리는 힘)도 같이 봐 달라고 하세요.'
      ],
      advice: advice,
      brief: brief,
      stretchLine: '어깨 — 옆으로 누워 뒤쪽 어깨 풀기 30초 × 3(주 5일)로 안으로 도는 폭을 지키고, 감속은 3초에 걸쳐 천천히 내리기 ' + t.dose + '.',
      rehabLine: '어깨 — 안으로 도는 폭을 ' + GIRD_DECEL.recheckWeeks + '주마다 재고, 감속 내리기를 주 2회(' + t.dose + ')로 4주에 걸쳐 늘리세요.',
      note: '옆으로 누워 뒤쪽 어깨 풀기는 위 어깨 브레이크 카드와 같은 동작이에요 — 두 카드가 같이 떠도 한 번만 하세요. 감속 연습은 \'천천히 내리는\' 쪽이 운동이고, 내리다 통증이 ' + GIRD_DECEL.stopPain + '/10을 넘으면 그날은 멈춥니다.',
      source: GIRD_DECEL.source,
      sourceShort: GIRD_DECEL.sourceShort,
      stats: GIRD_DECEL_STATS
    };
  }

  /* ---------- 같은 자세, 다른 타구 — 기만(속임수) 읽기·쓰기 (bm-v1.169.0) ----------
   * [PARK19] Park S.H., Ryu D., Uiga L., Masters R., Abernethy B. & Mann D.L. (2019),
   *   Perception 48(4):330-337 (DOI: 10.1177/0301006619837874) — 숙련 12명·미숙련 12명이
   *   실제 선수가 친 기만/비기만 오버헤드 타구 영상을 보고 셔틀 착지 방향을 예측했습니다.
   *   라켓·손목처럼 움직임 자체가 보이는 정보(저공간주파수)에서는 숙련자가 기만도 잘 갈랐지만,
   *   얼굴·시선 같은 겉모습 정보가 강조된 조건에서는 기만 방향 맞히기 정확도가 떨어졌습니다
   *   (p = .050, 정상·저주파 조건과 차이 없음). → 읽는 쪽은 얼굴·시선이 아니라 라켓면·손목을 봅니다.
   * [RYU18] Ryu D., Abernethy B., Park S.H. & Mann D.L. (2018), Front Psychol 9:1132
   *   (DOI: 10.3389/fpsyg.2018.01132 · PMC6108161) — 배드민턴 초심 36명(분석 33명)을 3일에 걸쳐
   *   영상 90개 × 4회(회당 약 30분) 훈련. 흐리게 본 그룹(저공간주파수)이 기만 타구 방향 맞히기에서
   *   대조군보다 좋아졌고(p = 0.005, d = 1.46), 1주 뒤 유지 검사에서도 차이가 남았습니다(p = 0.020).
   *   훈련 뒤 시선이 '라켓-셔틀 접점'에 더 오래 머물렀습니다(p = 0.028).
   *   → 앱의 '눈을 살짝 가늘게 떠 라켓 접점만 보기' 드릴 근거(영상 대신 코트에서 하는 코칭 적용).
   * [ELG14] El-Gizawy H. & Akl A.-R. (2014), Journal of Sports Research 1(3):49-56
   *   (DOI: 10.18488/journal.90/2014.1.3/90.3.49.56) — 런던올림픽 결선 6경기(8강 2·4강 2·동메달·결승)
   *   230개 스매시를 Dartfish로 분석. 상대가 반응을 시작하기까지 걸린 시간이 기만 없는 스매시
   *   115.16±27.22ms, 팔 기만 174.29±44.15ms, 복합 기만(라켓·팔·몸·손목) 281.16±56.56ms였습니다.
   *   → 쓰는 쪽은 한 가지가 아니라 라켓·손목·몸·시선을 함께 속이는 복합 기만이 가장 늦게 읽힙니다.
   * [LIAO14] Liao W.-C., Pan K.-M., Hsueh Y.-C. & Tsai C.-L. (2014), ISBS Proceedings — 엘리트 8명 3D 분석.
   *   리버스 슬라이스 드롭이 일반 드롭보다 어깨 벌림이 커서 스매시 준비 자세와 비슷했습니다.
   *   → 스매시와 같은 어깨로 치는 리버스 슬라이스 드롭이 '같은 자세' 기만의 기본형.
   * 화면 문구는 코트 말로만 쓰고, 반응 시간·p값 같은 수치는 stats와 참고 논문 한 줄에만 둡니다.
   * 같은 입력이면 항상 같은 결과(순수 함수). */
  var DECEPTION = {
    title: '같은 자세, 다른 타구 — 기만',
    label: '실전 드릴 · 약 10분',
    minutes: 10,
    skillWords: ['드롭', '클리어'],
    noteWords: ['기만', '속임', '속이', '페이크', '같은 자세', '눈속임', '가짜'],
    /* [ELG14] 상대 반응 시작까지 — 기만 없음 / 팔 기만 / 복합 기만 (ms) */
    noDeceptionMs: 115.16,
    armMs: 174.29,
    complexMs: 281.16,
    smashes: 230,
    matches: 6,
    /* [RYU18] 흐린 눈 훈련 — 3일 · 4회 · 영상 90개 · 참가 36명(분석 33명) · 1주 유지 */
    trainDays: 3,
    trainSessions: 4,
    trainClips: 90,
    trainN: 36,
    keepDays: 7,
    /* [PARK19] 숙련 12명 · 미숙련 12명 */
    skilledN: 12,
    lessN: 12,
    source: 'Park et al., Perception 48(4):330-337, 2019 (DOI: 10.1177/0301006619837874) · ' +
      'Ryu et al., Front Psychol 9:1132, 2018 (DOI: 10.3389/fpsyg.2018.01132) · ' +
      'El-Gizawy & Akl, Journal of Sports Research 1(3):49-56, 2014 ' +
      '(DOI: 10.18488/journal.90/2014.1.3/90.3.49.56) · ' +
      'Liao et al., ISBS Proceedings, 2014',
    sourceShort: '참고 논문 · Park 2019 Perception (기만은 라켓·손목 움직임으로 읽힘) · ' +
      'Ryu 2018 Front Psychol (흐린 눈으로 라켓 접점 보기 3일) · El-Gizawy 2014 J Sports Res (복합 기만)',
    tiers: {
      low: {
        label: '초심~D조', drill: '같은 백스윙 3구', sets: '10개 × 2세트',
        how: '스매시·드롭·클리어를 백스윙 끝까지 똑같이 만들어 10개. 파트너는 라켓면만 보고 어디로 오는지 소리 내어 말해 봅니다. 몇 개를 맞혔는지 세어 두고, 10개씩 2세트.'
      },
      mid: {
        label: 'C~B조', drill: '리버스 슬라이스 드롭 + 라켓면 읽기', sets: '12개 × 3세트',
        how: '파트너가 스매시와 같은 어깨 벌림으로 드롭과 클리어를 번갈아 칩니다. 읽는 쪽은 눈을 살짝 가늘게 떠 라켓-셔틀 접점만 보고 방향을 먼저 말한 뒤 움직입니다. 12개 중 몇 개를 먼저 갈랐는지 세고, 3세트 안에 9개를 넘기세요.'
      },
      high: {
        label: 'A~자강', drill: '복합 기만 + 끝 세트 읽기', sets: '15개 × 3세트',
        how: '라켓 방향·손목·몸·시선을 함께 쓰는 복합 기만으로 15개. 읽는 쪽은 마지막 접점만 보고 갈라낸 뒤 첫발까지 이어서. 마지막 세트는 지친 상태에서 하는데, 지친 끝에 기만에 더 잘 속하는지 보세요.'
      }
    }
  };
  var DECEPTION_STATS = {
    minutes: DECEPTION.minutes,
    noDeceptionMs: DECEPTION.noDeceptionMs,
    armMs: DECEPTION.armMs,
    complexMs: DECEPTION.complexMs,
    smashes: DECEPTION.smashes,
    matches: DECEPTION.matches,
    trainDays: DECEPTION.trainDays,
    trainSessions: DECEPTION.trainSessions,
    trainClips: DECEPTION.trainClips,
    trainN: DECEPTION.trainN,
    keepDays: DECEPTION.keepDays,
    skilledN: DECEPTION.skilledN,
    lessN: DECEPTION.lessN,
    tiers: 3
  };
  /* 급수 → 기만 단계 (low 초심~D조 / mid C~B조 / high A조~자강) */
  function deceptionTierOf(level) {
    var tier = GRADE_TIER[gradeOf(level)];
    if (tier == null || tier < 0) return 'mid';
    return tier <= 1 ? 'low' : (tier >= 4 ? 'high' : 'mid');
  }

  /* deceptionGuide(painList, weakSkills, ctx)
   *   ctx: { note, level, todayPains }
   *   → { on, level:'skill'|'note', title, label, minutes, tier, tierLabel,
   *       cue[], drills[], reason, advice, brief, rehabLine, note, source, sourceShort, stats }
   * 켜지는 조건: 오늘/최근 약점에 드롭·클리어가 있을 때, 메모에 기만·속임 이야기가 있을 때.
   * 어깨·팔꿈치가 아픈 날은 스매시를 빼고 드롭·클리어만 하도록 문장을 바꿉니다. */
  function deceptionGuide(painList, weakSkills, ctx) {
    ctx = ctx || {};
    var pains = (painList || []).filter(Boolean);
    var weak = (weakSkills || []).filter(Boolean);
    var noteText = String(ctx.note || '');

    var skill = '';
    for (var i = 0; i < weak.length && !skill; i++) {
      var w = String(weak[i]);
      for (var a = 0; a < DECEPTION.skillWords.length; a++) {
        if (w.indexOf(DECEPTION.skillWords[a]) >= 0) { skill = w; break; }
      }
    }
    var word = '';
    for (var k = 0; k < DECEPTION.noteWords.length; k++) {
      if (noteText.indexOf(DECEPTION.noteWords[k]) >= 0) { word = DECEPTION.noteWords[k]; break; }
    }

    var on = !!skill || !!word;
    var level = skill ? 'skill' : (word ? 'note' : '');

    var tier = deceptionTierOf(ctx.level);
    var t = DECEPTION.tiers[tier];
    var armPain = pains.filter(function (p) { return p === '어깨' || p === '팔꿈치'; });

    if (!on) {
      return {
        on: false, level: '', title: '', label: '', minutes: 0, tier: tier, tierLabel: t.label,
        cue: [], drills: [], reason: '', advice: '', brief: '', rehabLine: '', note: '',
        source: '', sourceShort: '', stats: DECEPTION_STATS
      };
    }

    /* 코트에서 바로 쓰는 포인트 — 쓰는 쪽(같은 자세)과 읽는 쪽(라켓면)을 한 카드에 */
    var cue = [
      '쓰는 쪽 — 드롭·클리어·스매시를 백스윙 끝까지 똑같이. 라켓면은 마지막 한 순간까지 돌리지 않고 손목은 나중에 씁니다. 상대는 얼굴과 어깨를 먼저 보고 방향을 정하니, 그 둘이 같으면 늦습니다.',
      '같은 어깨로 치기 — 스매시와 비슷한 어깨 벌림으로 리버스 슬라이스 드롭을 치면, 준비 자세만 보고는 스매시인지 드롭인지 갈라낼 수 없어요.',
      '한 가지보다 여러 개를 함께 속이기 — 라켓 방향·손목·몸·시선을 같이 쓰는 복합 기만이 가장 늦게 읽힙니다(실제 결선 스매시 분석에서 반응 시간이 가장 길었습니다).',
      '읽는 쪽 — 상대 얼굴·시선은 보지 말고 라켓면과 셔틀이 라켓에 닿는 그 지점만 보세요. 그 움직임이 보이면 기만도 풀립니다.',
      '읽기 연습은 눈을 살짝 가늘게 떠서(초점을 조금 풀어서) 라켓 접점만 보기 — 겉모습을 빼고 보는 연습을 사흘만 해도 기만을 덜 속고, 일주일 뒤에도 남습니다.'
    ];
    if (armPain.length) {
      cue.push('어깨·팔꿈치가 아픈 날은 스매시를 빼고 드롭·클리어만 같은 자세로 — 힘은 60%로 줄이고 맞힌 개수만 세세요.');
    }

    var reason = '';
    if (level === 'skill') {
      reason = '오늘 ' + withJosa(skill, '을', '를') + ' 약점으로 골랐어요. ' +
        (skill.indexOf('드롭') >= 0
          ? '드롭에 늦는 건 첫발만의 문제가 아니에요. 상대 얼굴·시선을 먼저 보고 방향을 정해 버리면, 정작 라켓면이 늦게 읽혀서 한 걸음 늦습니다.'
          : '클리어는 드롭·스매시와 백스윙이 거의 같아요. 라켓면을 읽지 못하면 "짧다·길다"를 늦게 정하게 되어 발이 먼저 서지 않습니다.') +
        ' 드롭과 클리어를 같은 백스윙으로 치게 해 놓고, 라켓면만 보고 갈라내는 연습이 필요해요.';
    } else {
      reason = '메모에 ‘' + word + '’ 이야기가 있어요. 기만은 힘으로 이기는 기술이 아니라, 상대가 방향을 먼저 정하게 만드는 기술입니다. ' +
        '오늘은 스매시·드롭·클리어를 같은 백스윙으로 10개씩 치고, 파트너가 라켓면만 보고 몇 개를 맞히는지 세어 보세요.';
    }

    var advice = (armPain.length ? '스매시는 빼고 ' : '') +
      '드롭·클리어·스매시를 백스윙 끝까지 같게, 라켓면은 마지막에. ' + t.drill + ' ' + t.sets +
      '. 파트너가 라켓면만 보고 몇 개 맞혔는지 세어 두세요.';
    var brief = '기만 — 같은 백스윙으로 드롭·클리어·스매시, 읽을 땐 얼굴 말고 라켓면. ' +
      t.drill + ' ' + t.sets + '.';

    return {
      on: true,
      level: level,
      weakHit: skill || '',    /* 2026-12-24 06:00 점검 — 처방이 오늘 고른 약점으로 켜졌는지 판단용 */
      title: DECEPTION.title,
      label: DECEPTION.label,
      minutes: DECEPTION.minutes,
      tier: tier,
      tierLabel: t.label,
      cue: cue,
      drills: [{ name: t.drill, sets: t.sets, how: t.how }],
      reason: reason,
      advice: advice,
      brief: brief,
      rehabLine: '기만 — 같은 백스윙 3구 + 라켓면 읽기(' + t.drill + ' ' + t.sets + ').',
      note: '읽는 쪽은 얼굴·시선이 아니라 라켓면과 셔틀-라켓 접점을 봅니다. 눈을 살짝 가늘게 떠 겉모습을 빼고 보는 연습이 기만 간파를 좋게 했고, 일주일 뒤에도 남았습니다.',
      source: DECEPTION.source,
      sourceShort: DECEPTION.sourceShort,
      stats: DECEPTION_STATS
    };
  }

  /* ---------- 백핸드 하이클리어 — 어깨 회전 · 짧은 끊어치기 (bm-v1.175.0) ----------
   * [KIM14] 김호묵·우상연 (2014), 「배드민턴 백핸드 클리어 타구유형에 따른 운동학적 변인 및
   *   근육활동 분석」, 한국운동역학회지 24(1):11-18 (DOI: 10.5103/kjsb.2014.24.1.011)
   *   — 대학 남자 엘리트 7명, 디지털 카메라 4대(3D) + Noraxon Telemyo 2400(EMG 1000Hz).
   *   언더핸드·사이드암·오버헤드(하이클리어) 세 가지를 비교했습니다.
   *   · 팔로스루 구간(P3)에서 요측수근굴근·신전근·이두·삼두·승모근 활성도가 오버헤드에서 가장 컸습니다
   *     → 가속 뒤에 팔로스루로 속도를 줄여 '짧게 끊는' 동작.
   *   · 임팩트 구간(P2) 손목 굴곡근·삼두·승모근 활성도도 오버헤드가 컸고,
   *     근위(삼두·승모) → 원위(손목 신전근·굴곡근) 순서로 최대 활성 시점이 늦어졌습니다
   *     → 몸통·어깨에서 손목으로 넘기는 순차 가속.
   *   · 백스윙에서 오버헤드가 어깨 회전각·골반 회전각·어깨 굴곡각이 가장 컸습니다.
   *   · 최대 팔꿈치 신전 각속도도 오버헤드가 가장 컸습니다(814.25±174.04°/s).
   *   · 논문 결론: "백스윙 시 어깨 회전을 더 크게 한 후 전완 각속도를 최대로 빠르게 하면서
   *     짧게 끊어 치는 동작이 필요하다" + "팔로스루를 가능하면 짧게 하는 것이 필요하다".
   * [HUANG02] Huang K-S., Huang C., Chang S-S. & Tsai C-L. (2002), 「Kinematic Analysis of Three
   *   Different Badminton Backhand Overhead Strokes」, ISBS Proceedings (DOI: 10.13140/2.1.4284.2881)
   *   — 남자 8명, 250Hz 3D. 백핸드 오버헤드 클리어·스매시는 손목 각속도가 셔틀 속도와
   *   유의하게 이어졌고(r = -.80 / -.72, p<.05), 드롭만 타구 전 어깨 각도가 컸습니다(r = .75).
   *   클리어 타점은 세 타구 중 가장 높았습니다.
   * 화면에는 '등이 살짝 보일 만큼 어깨·골반을 먼저 돌린다 → 팔꿈치 → 전완·손목 순서로 짧게 끊는다 →
   * 팔로스루는 어깨 앞에서 멈춘다'는 코트 말만 두고, 각도·각속도·p값·DOI는 stats와 참고 한 줄에만 둡니다.
   * 실존 선수 이름은 쓰지 않습니다.
   * 같은 입력이면 항상 같은 결과(순수 함수). */
  var BACKHAND_CLEAR = {
    title: '백핸드 하이클리어',
    label: '어깨 회전 · 짧은 끊어치기 · 약 10분',
    minutes: 10,
    /* 약점 목록에서 잡는 말 — '하이클리어'도 '클리어'로 걸립니다 */
    weakWords: ['클리어', '백핸드', '하이클리어', '드롭', '수비'],
    /* 메모에 이 말이 있을 때만 켜집니다 */
    noteWords: ['백핸드', '백클리어', '하이클리어', '백핸드 드롭'],
    /* 상지 관절 — 이 부위가 아픈 날은 강한 끊어치기 드릴을 뺍니다 */
    painAreas: ['손목', '팔꿈치', '어깨'],
    painSafeMax: 3,
    /* [KIM14] 원문 수치 — 화면 본문에는 없고 stats·참고 한 줄에만 */
    shoulderRotDeg: 145.9, underShoulderDeg: 73.8, sideShoulderDeg: 75.5,
    pelvisRotDeg: 155.0, underPelvisDeg: 68.0, sidePelvisDeg: 67.0,
    shoulderFlexDeg: 99.2,
    elbowExtVel: 814.25, elbowExtSd: 174.04,
    /* [HUANG02] 손목 각속도 ↔ 셔틀 속도 상관(클리어·스매시) / 드롭의 어깨 각도 상관 */
    wristClearR: -0.80, wristSmashR: -0.72, dropShoulderR: 0.75,
    eliteN: 7, hueN: 8,
    tiers: {
      low: {
        label: '초심',
        line: '초심은 공 없이 등이 보일 만큼 어깨를 돌리는 폼과 어깨 앞에서 멈추는 팔로스루부터 — 파트너 토스는 8개씩 두 세트만 하세요.',
        drills: [
          {
            name: '그림자 백핸드 백스윙', sets: '10회 × 2세트',
            how: '공 없이 라켓만 들고, 라켓 반대발(오른손이면 왼발)을 타구 방향으로 디디며 등을 상대 쪽으로 살짝 보여줄 만큼 어깨·골반을 함께 돌립니다. 그 자세에서 팔꿈치를 먼저 올리고 전완·손목을 짧게 끊어 보세요. 거울이나 폰으로 등이 돌아간 각도만 확인하면 됩니다.'
          },
          {
            name: '파트너 토스 백핸드 클리어', sets: '8개 × 2세트',
            how: '파트너가 머리 위로 낮게 올려 주는 공을, 공이 오기 전에 어깨를 돌려 둔 채 머리 앞·위에서 맞힙니다. 치고 나서 라켓은 어깨 앞에서 멈추기 — 8개 중 몇 개가 코트 뒤까지 갔는지 세어 보세요.'
          }
        ]
      },
      mid: {
        label: 'C·D조',
        line: 'C·D조는 어깨·골반 회전을 몸에 익힌 뒤 파트너 토스로 10개씩 세 세트 — 팔로스루가 길어지는 공만 따로 세어 보세요.',
        drills: [
          {
            name: '어깨·골반 회전 백스윙', sets: '12회 × 2세트',
            how: '발을 어깨너비로 서고 라켓 반대발을 반보 내디디며 등을 상대에게 살짝 보여 줍니다. 등이 보인 채로 1초 멈췄다가 팔꿈치 → 전완 → 손목 순서로 짧게. 어깨만 돌리고 골반이 따라오지 않으면 팔로 치는 느낌이 남습니다.'
          },
          {
            name: '파트너 토스 백핸드 하이클리어', sets: '10개 × 3세트',
            how: '파트너가 후위로 올려 주면 백핸드로 코트 뒤까지 보냅니다. 타점은 머리 위·살짝 앞 — 공이 몸 뒤로 밀리면 어깨 회전을 못 쓰고 팔로만 치게 됩니다. 세트마다 코트 뒤까지 간 개수를 세세요.'
          },
          {
            name: '짧은 팔로스루 체크', sets: '10개 × 2세트',
            how: '클리어와 백핸드 드롭을 번갈아 10개. 어느 쪽이든 치고 난 라켓이 어깨 앞에서 멈추는지 봅니다. 팔로스루가 크게 돌면 다음 첫발이 늦어지고, 드롭과 클리어의 준비 자세도 갈라집니다.'
          }
        ]
      },
      upper: {
        label: 'A·B조',
        line: 'A·B조는 뒤로 물러난 자리에서 12개씩 세 세트 — 같은 백스윙으로 드롭까지 섞어 팔로스루가 짧은지 확인하세요.',
        drills: [
          {
            name: '회전 백스윙 + 스텝', sets: '12회 × 3세트',
            how: '뒤로 물러나는 스텝과 어깨 회전을 붙입니다. 마지막 발이 닿는 순간 등이 상대 쪽으로 살짝 보여야 하고, 그 자세에서 팔꿈치가 먼저 올라옵니다. 스텝이 늦으면 어깨가 안 돌아 팔로 치게 됩니다.'
          },
          {
            name: '뒤로 물러난 자리 백핸드 클리어', sets: '12개 × 3세트',
            how: '파트너가 깊게 올려 주면 베이스라인 근처에서 백핸드 하이클리어로 코트 뒤까지. 타점이 높을수록 클리어가 멀리 가니, 공이 오기 전에 어깨를 돌려 두고 머리 위에서 맞히세요.'
          },
          {
            name: '같은 백스윙 백핸드 드롭', sets: '8개 × 2세트',
            how: '백스윙 끝 자세와 팔로스루 정지 지점을 클리어와 똑같이 두고, 마지막 손목 각도만 바꿔 드롭을 섞습니다. 상대가 준비 자세만 보고 갈라내지 못하면 성공 — 몇 개나 속았는지 파트너에게 물어보세요.'
          }
        ]
      },
      high: {
        label: '선수부·자강',
        line: '선수부·자강은 베이스라인 뒤 딥 백핸드 클리어 15개씩 세 세트 — 지친 마지막 세트에서도 어깨 회전과 짧은 팔로스루가 남는지 보세요.',
        drills: [
          {
            name: '딥 백핸드 하이클리어', sets: '15개 × 3세트',
            how: '베이스라인 뒤로 물러난 자리에서 백핸드 하이클리어로 코트 뒤까지 보냅니다. 어깨 회전이 작아지면 같은 힘으로도 공이 짧아지니, 세트마다 코트 뒤에 떨어지는 개수를 세세요.'
          },
          {
            name: '클리어 ↔ 드롭 같은 백스윙', sets: '12개 × 3세트',
            how: '백스윙·팔로스루를 똑같이 두고 클리어와 드롭을 번갈아 12개. 마지막 손목만 다르게 쓰고, 치고 난 라켓은 어깨 앞에서 멈춥니다. 파트너가 방향을 먼저 말하는지로 확인하세요.'
          },
          {
            name: '3구 전개 — 클리어 → 드롭 → 클리어', sets: '10회 × 2세트',
            how: '백핸드 클리어로 뒤로 보내고, 짧게 돌아온 공을 백핸드 드롭, 다시 올라온 공을 클리어로 마무리합니다. 세 번 모두 어깨를 먼저 돌리고 팔로스루를 끊는 게 목표 — 지친 끝에 팔로스루가 커지는지 보세요.'
          }
        ]
      }
    },
    /* 상지 통증 날 — 강한 끊어치기 대신 가벼운 폼·감각만 */
    guardDrills: [
      {
        name: '라켓 없이 어깨 회전 폼', sets: '10회 × 2세트',
        how: '라켓을 들지 않고 등을 살짝 보여줄 만큼 어깨·골반만 돌렸다 돌아옵니다. 힘은 30%로, 통증이 올라오면 바로 멈추세요. 몸통이 먼저 돌아가는 순서만 확인하면 됩니다.'
      },
      {
        name: '사이드암·언더핸드 감각', sets: '8개 × 2세트',
        how: '아래에서 올려 주는 공을 사이드암·언더핸드로 50~60% 힘으로만 보냅니다. 손목을 튕기지 말고 어깨가 돌아가는 감각만 확인 — 아프면 그 공은 세지 말고 쉬세요.'
      }
    ],
    source: '김호묵·우상연, 한국운동역학회지 24(1):11-18, 2014 (DOI: 10.5103/kjsb.2014.24.1.011) · ' +
      'Huang et al., ISBS Proceedings, 2002 (DOI: 10.13140/2.1.4284.2881)',
    sourceShort: '참고 논문 · 김호묵·우상연 2014 한국운동역학회지 (백핸드 하이클리어 어깨 회전·짧은 팔로스루) · ' +
      'Huang 2002 ISBS (클리어는 손목 각속도)'
  };
  var BACKHAND_CLEAR_STATS = {
    minutes: BACKHAND_CLEAR.minutes,
    painSafeMax: BACKHAND_CLEAR.painSafeMax,
    shoulderRotDeg: BACKHAND_CLEAR.shoulderRotDeg,
    underShoulderDeg: BACKHAND_CLEAR.underShoulderDeg,
    sideShoulderDeg: BACKHAND_CLEAR.sideShoulderDeg,
    pelvisRotDeg: BACKHAND_CLEAR.pelvisRotDeg,
    underPelvisDeg: BACKHAND_CLEAR.underPelvisDeg,
    sidePelvisDeg: BACKHAND_CLEAR.sidePelvisDeg,
    shoulderFlexDeg: BACKHAND_CLEAR.shoulderFlexDeg,
    elbowExtVel: BACKHAND_CLEAR.elbowExtVel,
    elbowExtSd: BACKHAND_CLEAR.elbowExtSd,
    wristClearR: BACKHAND_CLEAR.wristClearR,
    wristSmashR: BACKHAND_CLEAR.wristSmashR,
    dropShoulderR: BACKHAND_CLEAR.dropShoulderR,
    eliteN: BACKHAND_CLEAR.eliteN, hueN: BACKHAND_CLEAR.hueN,
    tiers: 4
  };
  /* 급수 → 백핸드 단계 (초심 / C·D조 / A·B조 / 선수부·자강) */
  function backhandTierOf(level) {
    var tier = GRADE_TIER[gradeOf(level)];
    if (tier == null || tier < 0) return 'mid';
    if (tier <= 0) return 'low';
    if (tier <= 2) return 'mid';
    return tier <= 4 ? 'upper' : 'high';
  }

  /* backhandGuide(painList, weakSkills, ctx)
   *   ctx: { note, level, todayPains, painLast }
   *   → { on, level:'weak'|'note', title, label, minutes, tier, tierLabel, guarded,
   *       why[], cue[], drills[], reason, advice, brief, guardLine, rehabLine, note, source, sourceShort, stats }
   * 켜지는 조건: 약점에 클리어·백핸드·하이클리어·드롭·수비, 메모에 백핸드·백클리어·하이클리어·백핸드 드롭.
   * 오늘 손목·팔꿈치·어깨가 아픈 날은 강한 끊어치기 드릴을 빼고 가벼운 폼·감각만 안내합니다(guarded). */
  function backhandGuide(painList, weakSkills, ctx) {
    ctx = ctx || {};
    var pains = (painList || []).filter(Boolean);
    var weak = (weakSkills || []).filter(Boolean);
    var noteText = String(ctx.note || '');

    var skill = '';
    for (var i = 0; i < weak.length && !skill; i++) {
      var w = String(weak[i]);
      for (var a = 0; a < BACKHAND_CLEAR.weakWords.length; a++) {
        if (w.indexOf(BACKHAND_CLEAR.weakWords[a]) >= 0) { skill = w; break; }
      }
    }
    var word = '';
    for (var k = 0; k < BACKHAND_CLEAR.noteWords.length; k++) {
      if (noteText.indexOf(BACKHAND_CLEAR.noteWords[k]) >= 0) { word = BACKHAND_CLEAR.noteWords[k]; break; }
    }
    /* 메모에 '백핸드 드롭'이 있으면 더 긴 말을 잡습니다(짧은 '백핸드'로 먼저 걸리지 않게) */
    if (noteText.indexOf('백핸드 드롭') >= 0) word = '백핸드 드롭';

    var on = !!skill || !!word;
    var level = skill ? 'weak' : (word ? 'note' : '');

    var tier = backhandTierOf(ctx.level);
    var t = BACKHAND_CLEAR.tiers[tier];
    var hot = pains.filter(function (p) { return BACKHAND_CLEAR.painAreas.indexOf(p) >= 0; });
    var hotToday = hot.filter(function (p) {
      return ctx.todayPains == null || ctx.todayPains.indexOf(p) >= 0;
    });
    var guarded = hot.length > 0;

    if (!on) {
      /* 꺼진 날은 화면에 아무 문장도 남기지 않습니다(기존 화면 그대로) */
      return {
        on: false, level: '', title: '', label: '', minutes: 0, tier: tier, tierLabel: t.label, guarded: false,
        why: [], cue: [], drills: [], reason: '', advice: '', brief: '', guardLine: '', rehabLine: '',
        note: '', source: '', sourceShort: '', stats: BACKHAND_CLEAR_STATS
      };
    }

    var why = [];
    if (word) why.push('메모 ‘' + word + '’');
    if (skill) why.push(skill + ' 약점');
    if (hotToday.length) why.push('오늘 ' + hotToday.join('·') + ' 통증');
    else if (hot.length) why.push('최근 일지 ' + hot.join('·') + ' 통증');

    /* 왜 이 순서인지 — 코트 말로 (각도·각속도·p값 없음) */
    var base = '백핸드 하이클리어가 짧게 안 나가는 건 손목 힘이 아니라 순서 문제인 경우가 많아요. ' +
      '몸을 옆으로만 돌리고 팔로 치면 어깨가 돌아갈 자리가 없어서, 아무리 세게 쳐도 공이 코트 뒤까지 가지 않습니다.';

    var reason = '';
    if (level === 'note') {
      reason = '오늘 메모에 ‘' + word + '’라고 적었어요. ' + base +
        ' 팔로스루까지 크게 돌리면 다음 자리로 돌아오는 첫발도 늦어집니다. 오늘은 어깨 회전 → 전완·손목 → 짧은 팔로스루 이 세 가지만 확인해 보세요.';
    } else {
      reason = '오늘 ' + withJosa(skill, '을', '를') + ' 약점으로 골랐어요. ' + base +
        (skill.indexOf('수비') >= 0
          ? ' 백핸드로 밀어내는 클리어가 짧으면 상대 공격 자리를 계속 내주게 됩니다 — 수비가 밀리는 것도 여기서 갈리는 경우가 많아요.'
          : (skill.indexOf('드롭') >= 0
            ? ' 클리어와 드롭은 백스윙이 거의 같아요. 클리어가 짧으면 드롭도 같이 짧아지고, 팔로스루가 길면 둘이 갈라져 상대에게 읽힙니다.'
            : ' 백핸드 클리어가 코트 뒤까지 가면 그 자리에서 드롭·스매시까지 같은 자세로 갈 수 있습니다.'));
    }

    /* 코트에서 바로 쓰는 포인트 — 순서 3가지 + 급수 안내 */
    var cue = [
      '① 등이 살짝 보일 만큼 어깨·골반 먼저 회전 — 라켓 반대발을 타구 방향으로 디디면서 등을 상대 쪽으로 살짝 보여 줄 만큼 어깨와 골반을 함께 돌려 두세요. 어깨만 돌리고 골반이 안 따라오면 팔로 치는 느낌이 남습니다.',
      '② 팔꿈치를 먼저 올리고 전완·손목 순서로 — 팔을 뻗어 치지 말고 몸통 회전에 팔꿈치가 따라 올라간 뒤, 마지막에 전완과 손목이 짧게 채찍처럼 나갑니다. 손목은 처음부터 힘을 주지 말고 마지막 순간에 대각선 위로만.',
      '③ 치고 난 뒤 팔로스루는 짧게 끊기 — 공을 보낸 뒤 라켓을 크게 돌리지 말고 어깨 앞에서 바로 멈추세요. 이렇게 끊어야 다음 첫발이 빠르고, 같은 백스윙으로 드롭까지 쓸 수 있습니다.',
      '타점은 머리 위·살짝 앞 — 공이 몸 뒤로 밀리면 어깨 회전을 못 써서 팔로만 치게 됩니다. 백핸드 클리어는 세 타구 중 타점이 가장 높았어요.'
    ];
    if (guarded) {
      cue.push('오늘 ' + hot.join('·') + '이 아프다고 남겼으니, 강하게 끊는 드릴은 빼고 아래 가벼운 폼·감각만 하세요. 통증이 ' +
        BACKHAND_CLEAR.painSafeMax + '/10 이하일 때만, 조금이라도 아프면 바로 멈춥니다.');
    }

    var drills = guarded ? BACKHAND_CLEAR.guardDrills.slice() : t.drills.slice();
    var firstSets = drills.length ? drills[1] ? drills[1].sets : drills[0].sets : '';

    var advice = guarded
      ? hot.join('·') + ' 통증이 있어 오늘은 강한 끊어치기를 빼요. 라켓 없이 어깨 회전 폼 10회 × 2세트와 50~60% 힘의 사이드암·언더핸드 8개 × 2세트로 순서만 확인하세요.'
      : '등을 살짝 보여 줄 만큼 어깨·골반을 먼저 돌린 뒤, 팔꿈치 → 전완·손목 순서로 짧게 끊어 치세요. ' +
        (drills[1] ? drills[1].name : drills[0].name) + ' ' + firstSets + '부터.';

    var brief = guarded
      ? '백핸드 하이클리어 — 오늘은 ' + hot.join('·') + ' 통증이라 강한 끊어치기 대신 어깨 회전 폼·사이드암 감각만.'
      : '백핸드 하이클리어 — 어깨·골반을 먼저 돌리고 팔꿈치 → 전완·손목 순서로 짧게 끊어 치고, 팔로스루는 어깨 앞에서 멈추기.';

    var guardLine = guarded
      ? (hotToday.length ? '오늘 ' : '최근 일지에서 ') + hot.join('·') + '을 아픈 부위로 남겼어요. ' + PAIN_RULE.stop +
        ' 통증이 ' + BACKHAND_CLEAR.painSafeMax + '/10 이하로 내려오면 아래 가벼운 폼·감각부터, 그 뒤에 파트너 토스 클리어를 넣으세요.'
      : '';

    return {
      on: true,
      level: level,
      title: BACKHAND_CLEAR.title,
      label: BACKHAND_CLEAR.label,
      minutes: BACKHAND_CLEAR.minutes,
      tier: tier,
      tierLabel: t.label,
      guarded: guarded,
      why: why,
      cue: cue,
      drills: drills,
      reason: reason,
      advice: advice,
      brief: brief,
      short: brief,
      line: t.line,
      guardLine: guardLine,
      rehabLine: guarded
        ? '백핸드 — ' + hot.join('·') + ' 통증이라 어깨 회전 폼 10회 × 2세트 + 50~60% 사이드암·언더핸드 8개 × 2세트.'
        : '백핸드 하이클리어 — ' + drills[0].name + ' ' + drills[0].sets +
          (drills[1] ? ' + ' + drills[1].name + ' ' + drills[1].sets : '') + '. 팔로스루는 어깨 앞에서 끊기.',
      note: '백핸드 클리어는 손목 힘보다 순서예요 — 엘리트 선수는 백스윙에서 어깨·골반을 크게 돌린 뒤 팔꿈치가 먼저 빨라지고 손목이 마지막에 따라왔습니다. 가속이 끝나면 팔로스루로 속도를 줄여 짧게 끊었고, 그래서 다음 동작이 빨랐습니다.',
      source: BACKHAND_CLEAR.source,
      sourceShort: BACKHAND_CLEAR.sourceShort,
      stats: BACKHAND_CLEAR_STATS
    };
  }

  /* ---------- 전완 회내(Pronation) — 스매시·클리어 속도의 핵심 (bm-v1.107.0) ----------
   * [PHOM20P] Phomsoupha·Jeuvrey·Laffaye (2020), Human Sport Medicine 20(2):99-107
   *   (DOI: 10.14529/hsm200212) — 숙련 8명·초심 14명, Vicon V8i 250Hz.
   *   어깨·팔꿈치를 90도로 고정한 채 '팔뚝 돌리기(회내)'와 '팔꿈치만 펴기'를 비교했습니다.
   *   · 회내가 라켓 헤드 속도 +16% · 가속도 +8% · 끝점 최대 각속도 +70%
   *   · 회내 2,430°/s vs 팔꿈치 펴기 912.3±334.3°/s (회내가 +61% 이상 빠름)
   *   · 최고 헤드 속도 — 숙련자 회내 33.9±5.8 m/s, 초심자 팔꿈치 펴기 20.9±4.8 m/s (두 집단 차이 39%)
   *   · 숙련자는 최대 가속에 더 빨리 도달(+31% 펴기 · +54% 회내), 회내 때 쓸어가는 각도 +25%
   * → 화면에서는 '손목을 튕긴다'는 흔한 오해를 '팔꿈치를 축으로 팔뚝을 돌린다(회내)'로 바로잡고,
   *   급수에 맞는 교정 드릴을 줍니다. 회외→회내 전환 큐는 코칭 적용이라 논문 수치와 분리해 적습니다.
   *   (원문 표기 [PHOM20]은 2020년 부상 리뷰라 같은 해 회내 논문은 [PHOM20P]로 구분합니다.) */
  var PRONATION = {
    headVelocityPct: 16,      /* [PHOM20P] 라켓 헤드 속도 증가 */
    accelPct: 8,              /* [PHOM20P] 가속도 증가 */
    angularPct: 70,           /* [PHOM20P] 끝점 최대 각속도 증가 */
    pronationAngular: 2430,   /* [PHOM20P] 회내 시 각속도 °/s */
    extensionAngular: 912.3,  /* [PHOM20P] 팔꿈치 펴기 시 각속도 °/s */
    expertSpeed: 33.9, noviceSpeed: 20.9,  /* 최고 헤드 속도 m/s */
    speedGapPct: 39,          /* 두 집단 최고 속도 차이 */
    sweptPct: 25,             /* 회내 때 쓸어가는 각도 */
    accelEarlierPct: 31       /* 숙련자가 더 빨리 최대 가속(펴기 기준) */
  };
  var PRONATION_SRC = 'Phomsoupha, Jeuvrey & Laffaye, Human Sport Medicine 20(2):99-107, 2020 (DOI: 10.14529/hsm200212)';
  var PRONATION_SRC_SHORT = '참고 논문 · Phomsoupha 2020 Human Sport Medicine (전완 회내 vs 팔꿈치 펴기)';

  /* 급수별 교정 드릴 — low(초심·D조) / mid(C조~A조) / high(선수부·자강) */
  var PRONATION_DRILLS = {
    low: [
      {
        name: '벽치기 회내 감각', sets: '10회 × 2세트',
        how: '벽에서 팔 하나 길이만큼 떨어져 라켓을 들고, 공 없이 벽을 향해 천천히 내려치는 동작만 합니다. 손이 어깨 높이에서 내려오는 순간 팔뚝을 안쪽으로 돌려(엄지가 바닥 쪽으로) 라켓 면이 벽을 보게 만들고 손목은 힘을 빼세요. 툭 치지 말고 3초에 한 번씩.'
      },
      {
        name: '셔틀 들고 회내 토스', sets: '10개 × 2세트',
        how: '셔틀을 반대손에 들고 던진 뒤, 팔꿈치를 거의 펴지 않고 팔뚝만 돌려 앞으로 보냅니다. 셔틀이 3~4m 앞으로 크게 포물선을 그리면 성공 — 힘보다 라켓 면이 닫히는 순간을 봅니다.'
      }
    ],
    mid: [
      {
        name: '섀도우 회외 → 회내 전환', sets: '10회 × 3세트',
        how: '백스윙에서 라켓 면을 살짝 연 채(회외) 어깨 위로 올린 뒤, 임팩트 자리에서 팔뚝을 안쪽으로 돌려 면을 닫습니다. 폰 카메라로 옆에서 찍어, 팔꿈치가 펴지기 전에 팔뚝이 먼저 도는지 확인하세요.'
      },
      {
        name: '하프 스매시(제자리) 회내', sets: '15개 × 3세트',
        how: '네트 앞 절반 코트에서 파트너가 올려 준 공을 힘 빼고 내려찍습니다. 점프 없이 제자리에서, 타점은 머리 위 — 라켓이 빨라지는 느낌이 팔꿈치가 아니라 팔뚝 안쪽에서 오는지 봅니다.'
      }
    ],
    high: [
      {
        name: '연속 스매시 회내 유지', sets: '10개 × 4세트',
        how: '멀티셔틀 10개를 이어서 받아 스매시합니다. 10개 중 3개만 전력, 나머지는 코스 정확도 — 마지막에 팔꿈치를 펴며 힘으로 치고 있지 않은지 봅니다.'
      },
      {
        name: '점프 스매시 · 회내 타이밍', sets: '8개 × 3세트',
        how: '점프 최고점에서 손목이 아니라 팔뚝 회전으로 면을 닫습니다. 착지 후 1초 버티기까지 한 동작으로 묶어, 회내를 쓰면서도 착지 자세가 무너지지 않는지 확인하세요.'
      }
    ]
  };

  /* pronationGuide(painList, weakSkills, level)
   *   켜지는 조건: 약점에 스매시·클리어(머리 위 샷)가 있을 때, 또는 통증에 팔꿈치·손목이 있을 때.
   *   → { on, level:'pain'|'overhead', title, label, tierLabel, reason, statLine, cue, drills,
   *       levelNote, source, sourceShort, stats }
   * 같은 입력이면 같은 결과(순수 함수). */
  function pronationGuide(painList, weakSkills, level) {
    var pains = painList || [];
    var weak = weakSkills || [];
    var overhead = weak.indexOf('스매시') >= 0 || weak.indexOf('클리어') >= 0;
    var armPain = pains.filter(function (p) { return p === '팔꿈치' || p === '손목'; });
    var on = overhead || armPain.length > 0;
    if (!on) {
      /* 꺼진 날은 화면에 아무 문장도 남기지 않습니다(기존 화면 그대로) */
      return { on: false, level: '', title: '', label: '전완 회내', tier: '', tierLabel: '',
        reason: '', statLine: '', cue: [], drills: [], levelNote: '',
        source: '', sourceShort: '', stats: PRONATION };
    }
    var tier = GRADE_TIER[gradeOf(level)];
    var band = tier != null && tier <= 1 ? 'low' : (tier != null && tier >= 5 ? 'high' : 'mid');
    var tierLabel = band === 'low' ? '초심·D조' : (band === 'high' ? '선수부·자강' : 'C조~A조');
    var levelNote = band === 'low'
      ? '처음엔 공 없이 벽치기·섀도우로 팔뚝이 도는 감각부터 익히세요.'
      : band === 'high'
        ? '연속 스매시에서 회내가 끝까지 유지되는지 봅니다 — 세기보다 면이 닫히는 타이밍이 먼저예요.'
        : '제자리 스매시에서 회내를 익힌 뒤 점프 스매시로 넓히세요.';

    return {
      on: on,
      level: armPain.length ? 'pain' : (overhead ? 'overhead' : ''),
      title: '스매시·클리어 — 손목 대신 팔뚝 돌리기',
      label: '전완 회내',
      tier: band,
      tierLabel: tierLabel,
      reason: armPain.length
        ? '팔꿈치·손목이 불편한 날일수록 팔꿈치를 펴서 힘으로 치는 습관부터 내려놓으세요. 팔꿈치를 펴는 쪽은 몸에 익어 있어서 그쪽에 기대기 쉬운데, 속도는 덜 나오고 팔꿈치·손목 힘줄만 먼저 지칩니다. 라켓은 손목으로 튕기는 게 아니라 팔꿈치를 축으로 팔뚝을 안쪽으로 돌릴 때(회내) 가장 빨라져요.'
        : '스매시·클리어가 약점이라면 힘을 더 쓰기 전에 팔뚝이 도는 방향부터 보세요. 라켓은 손목으로 튕기는 게 아니라 팔꿈치를 축으로 팔뚝을 안쪽으로 돌릴 때(회내) 가장 빨라집니다.',
      statLine: '팔뚝을 돌리면 1초에 2,430도(팔꿈치만 펴면 912도) — 같은 힘으로 라켓 헤드가 16% 더 빨라져요. ' +
        '초심자는 팔꿈치만 펴서 초속 21m에서 멈췄고, 숙련 선수는 팔뚝을 돌려 34m까지 냈습니다(39% 차이).',
      cue: [
        '백스윙은 라켓 면을 살짝 연 채(회외) 어깨 위로 → 임팩트에서 팔뚝을 안쪽으로 돌려 면 닫기',
        '손목은 마지막에 힘 빼기 — 손목만 튕기면 속도보다 팔꿈치·손목 힘줄이 먼저 지쳐요',
        '지치면 팔꿈치 펴기로 돌아가요 — 마지막 세트에서 팔꿈치를 펴고 있지 않은지 한 번만 확인'
      ],
      drills: PRONATION_DRILLS[band].map(function (d) { return { name: d.name, sets: d.sets, how: d.how }; }),
      levelNote: levelNote,
      source: PRONATION_SRC,
      sourceShort: PRONATION_SRC_SHORT,
      stats: PRONATION
    };
  }

  /* ---------- 무릎 통증 · 허벅지 뒤 뻣뻣함 → 허리 통증 연쇄 예방 (bm-v1.83.0) ----------
   * [APRI23] 무릎 부상 이력이 있는 주니어 선수는 허벅지 뒤(햄스트링) 유연성과 몸통 근력이 함께 낮았고,
   *   그게 허리 통증 위험으로 이어졌습니다. [SATRA25] 허리 통증이 있는 동호인은 몸통 회전 버티기의
   *   좌우 차이가 기능 불편과 연결됐습니다(일반 코어 운동만으로는 부족).
   * 화면에서는 '무릎이 아프면 허리까지 온다'는 연쇄만 쉬운 말로 설명하고, 용어·수치는 stats에만 둡니다. */
  var CHAIN = {
    label: '무릎·허리 연쇄',
    title: '무릎 → 허리 연쇄 보호',
    thresholdTitle: '쉬운 기준',
    checkTitle: '자가 체크',
    guideTitle: '오늘 할 것',
    reasonKnee: '무릎이 불편하거나 허벅지 뒤쪽이 뻣뻣하면 몸통 힘이 떨어져 허리까지 아파질 수 있어요. 운동 전후 허벅지 뒤 스트레칭과 양쪽 균형 코어 버티기(사이드 플랭크)를 같이 챙겨 주세요.',
    reasonBack: '허리가 불편한 날은 허벅지 뒤가 뻣뻣하거나 몸통 좌우 힘이 기울어져 있을 때가 많아요. 운동 전후 허벅지 뒤 스트레칭과 양쪽 균형 코어 버티기(사이드 플랭크)를 같이 챙겨 주세요.',
    thresholds: [
      '무릎이 아파 다리를 덜 쓰면 그쪽 허벅지·엉덩이 힘이 먼저 빠져요',
      '허벅지 뒤가 뻣뻣하면 허리를 대신 굽혀 숙이게 되고, 그게 허리 통증으로 이어져요',
      '몸통 좌우 버티는 힘이 한쪽만 약해도 스매시 회전 때 허리가 버티다 지쳐요'
    ],
    checks: [
      { name: '허벅지 뒤 뻣뻣한지', how: '바닥에 앉아 한쪽 다리를 펴고 손이 발끝에 닿는지 봅니다. 무릎이 굽거나 허리가 둥글게 말리면 허벅지 뒤가 굳은 신호예요.' },
      { name: '한쪽만 아픈지', how: '무릎이 아픈 쪽 다리를 덜 쓰면 엉덩이·허리 힘이 그쪽만 빠집니다. 아픈 쪽과 반대쪽을 나란히 비교해 보세요.' },
      { name: '사이드 플랭크 좌우 시간', how: '옆으로 누워 팔꿈치로 버티며 좌우 시간을 재 봅니다. 한쪽이 20% 넘게 짧으면 그쪽 몸통이 약한 신호예요.' }
    ],
    guides: [
      { name: '허벅지 뒤 스트레칭 30초 × 좌우 2번', how: '앉아서 한 다리를 펴고 허리를 편 채 몸을 앞으로 — 숨을 내쉬며 30초, 좌우 2번씩. 코트 오기 전과 마친 뒤에 해요.' },
      { name: '사이드 플랭크 좌우 같은 시간 (20초 × 2)', how: '옆으로 누워 팔꿈치·발 옆면으로 버팁니다. 약한 쪽을 더 길게 하지 말고, 양쪽을 같은 시간으로 채워 좌우 차이를 줄이세요.' },
      { name: '엉덩이 들기 · 새처럼 버티기 10회', how: '누워서 엉덩이 들어올리기 15회 + 네 발로 엎드려 반대 팔·다리 뻗기 10회씩. 허리를 젖히지 말고 배에 힘을 주세요.' }
    ],
    stats: {
      kneeFlexR: { male: -0.575, female: -0.304 },
      kneeTmsR: { male: -0.227, maleP: 0.082, female: -0.354, femaleP: 0.006 },
      backRotationR: 0.174, backRotationP: 0.049
    },
    source: 'Apriantono et al., Int J Hum Mov Sports Sci 11(5), 2023 (DOI: 10.13189/saj.2023.110504) · ' +
      'Satra & Bhurke, IOSR J Sports Phys Educ 12(5):01-06, 2025 (DOI: 10.9790/6737-1205010612)',
    sourceShort: '참고 논문 · Apriantono 2023 Int J Hum Mov Sports Sci · Satra 2025 IOSR'
  };

  /* 통증 부위가 무릎·허리(·허벅지)일 때 연쇄 예방 카드를 켜고, 어느 쪽에서 시작됐는지에 맞춰 문장을 고릅니다 */
  function guardChain(painList) {
    var pains = (painList || []).filter(Boolean);
    var areas = pains.filter(function (p) { return p === '무릎' || p === '허리' || p === '허벅지'; });
    var back = areas.indexOf('허리') >= 0;
    var knee = areas.indexOf('무릎') >= 0;
    return {
      label: CHAIN.label,
      title: CHAIN.title,
      thresholdTitle: CHAIN.thresholdTitle,
      checkTitle: CHAIN.checkTitle,
      guideTitle: CHAIN.guideTitle,
      on: areas.length > 0,
      level: back ? 'back' : (knee ? 'knee' : 'hamstring'),
      areas: areas.slice(),
      reason: areas.length ? (back ? CHAIN.reasonBack : CHAIN.reasonKnee) : '',
      thresholds: CHAIN.thresholds.slice(),
      checks: CHAIN.checks.map(function (x) { return { name: x.name, how: x.how }; }),
      guides: CHAIN.guides.map(function (x) { return { name: x.name, how: x.how }; }),
      source: CHAIN.source,
      sourceShort: CHAIN.sourceShort,
      stats: CHAIN.stats
    };
  }

  /* 최근 일지에서 가져온 통증은 '오늘'이 아니라 그 날짜로 밝힙니다 (bm-v1.153.0)
   *   2026-12-08 06시 점검 — 오늘 일지에 '발목'만 남겼는데 최근 30일 3회 이상인 '어깨'가
   *   함께 들어와, 어깨 카드가 맨 위에서 "어깨를 오늘 통증 부위로 남겼어요"라고 적혔습니다. */
  function painRecentLine(names, date) {
    var who = (names || []).filter(Boolean).join('·');
    if (!who) return '';
    var when = date ? U.shortDay(date) : '';
    return '최근 일지' + (when ? '(' + when + ')' : '') + '에서 ' + who + ' 통증을 남겼어요.';
  }

  /* jointGuard(painList, weakSkills, ctx)
   *   → { shoulder:{on,level,reason,...}, lower:{on,level,reason,window,...} }
   * 어깨: 통증에 '어깨'가 있거나 스매시·클리어(오버헤드)를 고른 날
   * 하지: 무릎·발목·아킬레스건 통증, 풋워크(런지 많은 날), 강도 8 이상·90분 이상, 주간 부하 급증
   * 같은 입력이면 항상 같은 결과 (순수 함수)
   *
   * bm-v1.153.0 — 오늘 직접 고른 부위(ctx.todayPains)와 최근 일지에서 가져온 부위를 나눕니다.
   *   · 오늘 고른 부위·오늘 조건은 기본 순서 그대로 앞에 두고,
   *   · 최근 일지에서만 가져온 부위는 "최근 일지(12/5)에서 어깨 통증을 남겼어요"로 적고 뒤(rank +40)로 밀립니다.
   *   · ctx.todayPains 를 넘기지 않으면(예전 호출) 모든 통증이 '오늘'로 동작합니다. */
  function jointGuard(painList, weakSkills, ctx) {
    ctx = ctx || {};
    var pains = (painList || []).slice();
    var weak = (weakSkills || []).slice();
    var intensity = ctx.intensity == null ? null : Number(ctx.intensity);
    var minutes = ctx.minutes == null ? null : Number(ctx.minutes);
    var zone = (ctx.load && ctx.load.zone) || '';
    var heavy = (intensity != null && intensity >= LOWER_RISK.heavyIntensity) ||
      (minutes != null && minutes >= LOWER_RISK.heavyMinutes) || zone === 'spike';
    /* 오늘 일지에서 직접 고른 통증 부위 (넘기지 않으면 전부 '오늘') */
    var todayPains = ctx.todayPains == null ? pains.slice() : (ctx.todayPains || []).slice();
    var pastDates = ctx.painLast || {};
    function isTodayArea(name) { return todayPains.indexOf(name) >= 0; }
    /* 한 블록에 섞인 부위를 오늘 / 최근 일지로 가릅니다 */
    function splitAreas(list) {
      var today = [], past = [];
      (list || []).forEach(function (n) { if (isTodayArea(n)) today.push(n); else past.push(n); });
      return { today: today, past: past };
    }
    function pastDateOf(list) {
      var best = '';
      (list || []).forEach(function (n) {
        var d = String(pastDates[n] || '');
        if (d && d > best) best = d;
      });
      return best;
    }
    /* 화면 순서 — 기본 순서(어깨 → 무릎·발목 → 연쇄 → 팔꿈치·손목)는 그대로 두고,
     * 최근 일지에서 가져온 통증만 아래로 밀어 오늘 고른 부위·오늘 조건이 먼저 읽히게 합니다 */
    function rankOf(b, base) {
      var today = (b.painToday || []).length;
      var past = (b.painPast || []).length;
      return base + ((!today && past) ? 40 : 0);
    }

    /* ---- 어깨 ---- */
    var shoulderPain = pains.indexOf('어깨') >= 0;
    var shoulderToday = shoulderPain && isTodayArea('어깨');
    var shoulderPast = shoulderPain && !shoulderToday;
    var overhead = weak.indexOf('스매시') >= 0 || weak.indexOf('클리어') >= 0;
    /* 오늘의 어깨 브레이크 — 메모(결림·묵직)·강도·시간까지 함께 보는 조건 (bm-v1.143.0) */
    var brake = shoulderBrakeGuide(pains, weak, ctx);
    var shoulder = guardShoulder(ctx.level);
    shoulder.on = shoulderPain || overhead || brake.on;
    shoulder.level = shoulderToday ? 'pain' : (shoulderPast ? 'past' : (overhead ? 'overhead' : brake.level));
    shoulder.brakeToday = brake;
    shoulder.painToday = shoulderToday ? ['어깨'] : [];
    shoulder.painPast = shoulderPast ? ['어깨'] : [];
    if (shoulderToday) {
      shoulder.reason = PAIN_RULE.stop + ' 어깨를 오늘 통증 부위로 남겼어요. 주로 쓰는 어깨가 반대쪽보다 안으로 덜 돌아가거나, 뒤쪽 버티는 힘이 약하면 스매시·클리어 때 어깨가 찝히기 쉬워요. 오늘은 스매시·클리어 개수를 절반으로 줄이고 아래 어깨 브레이크(뒤쪽 풀기 → 3초 버티기)부터 해 보세요.';
    } else if (shoulderPast) {
      shoulder.reason = painRecentLine(['어깨'], pastDateOf(['어깨'])) +
        ' 오늘 골랐던 부위는 아니지만, 최근에 아팠던 어깨라면 스매시·클리어를 몰아치기 전에 아래 어깨 브레이크(뒤쪽 풀기 → 3초 버티기)로 먼저 풀어 주세요. 주로 쓰는 어깨가 반대쪽보다 안으로 덜 돌아가거나 뒤쪽 버티는 힘이 약하면 스매시·클리어 때 어깨가 찝히기 쉬워요.';
    } else if (overhead) {
      shoulder.reason = '주로 쓰는 어깨가 반대쪽보다 안으로 덜 돌아가거나, 뒤쪽 버티는 힘이 약하면 스매시·클리어 때 어깨가 찝히기 쉬워요. 머리 위로 치는 날은 코트 전후로 아래 어깨 브레이크 3가지를 넣어 주면 훨씬 편해져요.';
    } else {
      /* 메모·강도·시간으로만 켜진 날은 오늘 어깨 브레이크 문장이 그대로 앞에 섭니다 */
      shoulder.reason = brake.on ? brake.reason : '';
    }

    /* ---- 무릎·발목 ---- */
    var lowerPain = pains.filter(function (p) { return p === '무릎' || p === '발목' || p === '아킬레스건'; });
    var lowerSplit = splitAreas(lowerPain);
    var footwork = weak.indexOf('풋워크') >= 0;
    var lower = guardLower(ctx.level);
    lower.on = lowerPain.length > 0 || footwork || heavy;
    lower.level = lowerSplit.today.length ? 'pain' : (lowerSplit.past.length ? 'past' : (heavy ? 'fatigue' : (footwork ? 'lunge' : '')));
    lower.pain = lowerPain.slice();
    lower.painToday = lowerSplit.today.slice();
    lower.painPast = lowerSplit.past.slice();
    lower.window = heavy
      ? '오늘은 ' + (minutes != null ? minutes + '분' : '훈련') + ' · 강도 ' + (intensity != null ? intensity : '-') +
        ' — 길거나 센 날은 마지막 30분에 다리 부상이 몰려요. 마지막 세트부터 백핸드 쪽 런지를 절반으로 줄이고, 대각선 뒤로 빠질 때는 발바닥 전체로 착지하세요.'
      : '';
    if (lowerSplit.today.length) {
      /* 오늘 고른 부위만 '오늘'로 적고, 최근 일지 부위는 따로 한 줄로 붙입니다 */
      lower.reason = PAIN_RULE.stop + ' ' + lowerSplit.today.join('·') + '을 오늘 통증 부위로 남겼어요.' +
        (lowerSplit.past.length ? ' ' + painRecentLine(lowerSplit.past, pastDateOf(lowerSplit.past)) : '') +
        ' 배드민턴 다리 부상은 대부분 지친 경기 후반에 몰려요. 오늘은 백핸드 쪽 런지와 깊은 런지를 줄이고 아래 보강을 먼저 하세요.';
    } else if (lowerSplit.past.length) {
      lower.reason = painRecentLine(lowerSplit.past, pastDateOf(lowerSplit.past)) +
        ' 오늘 골랐던 부위는 아니지만, 최근에 아팠던 다리라면 오늘은 백핸드 쪽 깊은 런지를 줄이고 아래 보강으로 먼저 다져 두세요. 배드민턴 다리 부상은 대부분 지친 경기 후반에 몰려요.';
    } else if (heavy) {
      lower.reason = '배드민턴 다리 부상은 대부분 지친 경기 후반에 몰려요. 피곤할수록 무릎이 덜 굽혀지고 착지가 딱딱해지거든요. 오늘처럼 길거나 센 날은 후반으로 갈수록 런지 질이 먼저 떨어지니 개수보다 착지와 무릎 정렬을 보세요.';
    } else {
      lower.reason = '배드민턴 다리 부상은 대부분 지친 경기 후반에 몰려요. 피곤할수록 무릎이 덜 굽혀지고 착지가 딱딱해지거든요. 풋워크·런지가 많은 오늘은 후반 착지가 흐트러지기 쉬우니 백핸드 쪽으로 깊게 뻗는 런지를 줄이고 발바닥 전체로 착지하세요.';
    }

    /* ---- 무릎·허리 연쇄 (무릎이 아프면 허리까지 이어지는 고리) ---- */
    var chain = guardChain(pains);
    var chainSplit = splitAreas(chain.areas || []);
    chain.painToday = chainSplit.today.slice();
    chain.painPast = chainSplit.past.slice();
    if (chain.on && chainSplit.past.length) {
      /* 최근 일지에서 가져온 부위만 있으면 그 사실을 앞에 밝힙니다 */
      chain.reason = (chainSplit.today.length ? '' : painRecentLine(chainSplit.past, pastDateOf(chainSplit.past)) + ' ') + chain.reason;
    }

    /* ---- 팔꿈치·손목 (라켓 엘보·손목 과사용) ----
     * 통증이 있을 때, 또는 머리 위 샷·드라이브를 약점으로 골랐는데
     * 강도가 세거나 길게 친 날(과사용이 쌓이기 쉬운 날)에 켜집니다. */
    var armPain = pains.filter(function (p) { return p === '팔꿈치' || p === '손목'; });
    var armSplit = splitAreas(armPain);
    var armWork = overhead;
    var arm = guardArm();
    arm.on = armPain.length > 0 || (armWork && heavy);
    arm.level = armSplit.today.length ? 'pain' : (armSplit.past.length ? 'past' : (armWork && heavy ? 'load' : ''));
    arm.pain = armPain.slice();
    arm.painToday = armSplit.today.slice();
    arm.painPast = armSplit.past.slice();
    if (armSplit.today.length) {
      arm.reason = PAIN_RULE.stop + ' ' + armSplit.today.join('·') + ' 통증을 오늘 일지에 남겼어요.' +
        (armSplit.past.length ? ' ' + painRecentLine(armSplit.past, pastDateOf(armSplit.past)) : '') +
        ' 배드민턴은 라켓을 계속 쥐고 손목으로 마무리하는 동작이 많아 팔꿈치·손목 힘줄이 먼저 지쳐요. 오늘은 스매시·드라이브 개수를 절반으로 줄이고 그립 힘을 빼면서, 아래 네 가지를 먼저 해 보세요.';
    } else if (armSplit.past.length) {
      arm.reason = painRecentLine(armSplit.past, pastDateOf(armSplit.past)) +
        ' 오늘 골랐던 부위는 아니지만 최근에 아팠던 곳이에요. 스매시·드라이브를 몰아 치기 전에 그립 힘을 빼고 아래 스트레칭을 먼저 넣어 주세요.';
    } else if (armWork && heavy) {
      arm.reason = '오늘은 머리 위 샷이나 드라이브를 많이 치는 날이에요. 스매시를 몰아 치면 팔꿈치·손목에 부담이 쌓여요. 세트 사이에 손목을 풀고, 코트 전후로 아래 스트레칭과 천천히 내리기를 넣어 주세요.';
    } else {
      arm.reason = '';
    }

    shoulder.rank = rankOf(shoulder, 0);
    lower.rank = rankOf(lower, 1);
    chain.rank = rankOf(chain, 2);
    arm.rank = rankOf(arm, 3);

    var on = [shoulder, lower, chain, arm]
      .filter(function (b) { return b.on; })
      .sort(function (a, b) { return a.rank - b.rank; })
      .map(function (b) { return b.label; });

    return {
      title: '관절 보호 체크',
      areas: on,
      label: on.length > 2 ? on[0] + ' 외 ' + (on.length - 1) + '곳' : on.join(' · '),
      shoulder: shoulder,
      lower: lower,
      chain: chain,
      arm: arm,
      heavy: heavy,
      painToday: todayPains.slice(),
      painPast: pains.filter(function (p) { return !isTodayArea(p); }),
      painStop: on.length ? PAIN_RULE.stop : ''
    };
  }

  /* ---------- 단식 vs 복식 부하·인터벌 기준 ----------
   * [ALC09] 단식 88.8%/96.8% vs 복식 75.5%/89.0% HRmax, 게임당 593.8 vs 314.5보.
   * [HOFF24] 남자복식·혼합복식 최단 랠리(5.6~6.7초)·최고 타구 빈도, 여자복식 최장 랠리(약 10.1초).
   * [SANT25] 단식이 체중 보정 외부 작업량·파워가 큼(ES 0.44 / 최상위급 0.88) → 근력·회복 관리. */
  var LOAD_STATS = {
    hrMeanSingles: 88.8, hrPeakSingles: 96.8,
    hrMeanDoubles: 75.5, hrPeakDoubles: 89.0,
    stepsSingles: 593.8, stepsDoubles: 314.5,
    singlesWorkES: 0.44, eliteWorkES: 0.88,
    mdRallySec: [5.6, 6.7], wdRallySec: 10.1
  };
  var LOAD_SRC = 'Alcock & Cable, Int J Perform Anal Sport 9(2):228-237, 2009 (DOI 10.1080/24748668.2009.11868479) · ' +
    'Hoffmann et al., Int J Perform Anal Sport, 2024 (DOI 10.1080/24748668.2024.2386830) · ' +
    'Santiano et al., J Sports Sci 43(12):1158-1166, 2025 (DOI: 10.1080/02640414.2025.2489863)';
  var LOAD_SRC_SHORT = 'Alcock & Cable 2009 Int J Perform Anal Sport · Hoffmann 2024 · Santiano 2025 J Sports Sci';

  var LOAD_GUIDE = {
    '단식': {
      rally: '8~12초 (전·후위 코너)',
      workRest: '1:2 — 8~12초 랠리 뒤 16~24초 회복',
      drill: '전후 코너 셔틀콕 연속 받기 8~12초',
      heart: '최대 심박수의 평균 88.8% · 최고 96.8% (복식은 75.5% · 89.0%)',
      steps: '게임당 593.8보 (복식 314.5보)',
      tips: [
        '단식은 몸무게 대비 움직이는 양도, 힘 쓰는 정도도 복식보다 커요 — 주 2회 하체 근력과 회복을 같이 챙기세요.',
        '심박이 최대 심박수의 96.8%까지 올라요. 세트 사이 60~90초는 줄이지 말고, 3세트째는 랠리 길이만 2초 줄이세요.'
      ]
    },
    '남자복식': {
      rally: '6~10초 (실전 평균 5.6~6.7초)',
      workRest: '1:1.5 — 6~10초 랠리 뒤 10~15초',
      drill: '드라이브·전위 연타 연속 받기 6~10초',
      heart: '최대 심박수의 평균 75.5% · 최고 89.0%',
      steps: '게임당 314.5보',
      tips: [
        '남자복식·혼합복식은 랠리가 가장 짧고 타구 빈도가 가장 높습니다 — 길게 끌지 말고 6~10초 초고빈도로 치세요.',
        '짧은 랠리 사이 회복도 짧아 심박 변동이 큽니다. 세트 사이 45~60초를 지키고 3세트부터는 드라이브 비중을 줄이세요.'
      ]
    },
    '혼합복식': {
      rally: '6~10초 (실전 평균 5.6~6.7초)',
      workRest: '1:1.5 — 6~10초 랠리 뒤 10~15초',
      drill: '전위 연타·중앙 드라이브 연속 받기 6~10초',
      heart: '최대 심박수의 평균 75.5% · 최고 89.0%',
      steps: '게임당 314.5보',
      tips: [
        '혼합복식은 남자복식과 함께 랠리가 가장 짧고 타구 빈도가 가장 높습니다 — 전위 연타 위주로 6~10초 반복하세요.',
        '남녀 역할이 나뉘니 남성은 후위 연속 공격, 여성은 전위 좌우 커버를 각각 세트로 나눠 부하를 맞추세요.'
      ]
    },
    '여자복식': {
      rally: '10~12초 (실전 평균 약 10.1초)',
      workRest: '1:1~1:1.5 — 10~12초 랠리 뒤 10~15초',
      drill: '지속 랠리 연속 받기 10~12초',
      heart: '최대 심박수의 평균 75.5% · 최고 89.0% (복식 기준)',
      steps: '게임당 314.5보 (복식 기준)',
      tips: [
        '여자복식은 랠리가 가장 길고 실제 경기시간 비율도 가장 높습니다 — 10~12초를 끊기지 않게 이어 가는 훈련이 맞습니다.',
        '랠리가 길어 실점이 천천히 쌓입니다. 세트 사이는 짧게 가져가되 3세트째에도 랠리 수를 줄이지 마세요.'
      ]
    },
    '복식': {
      rally: '6~10초 (남자복식·혼합복식 5.6~6.7초 · 여자복식 약 10.1초)',
      workRest: '1:1.5 — 6~10초 랠리 뒤 10~15초',
      drill: '드라이브·전위 연타 연속 받기 6~10초',
      heart: '최대 심박수의 평균 75.5% · 최고 89.0%',
      steps: '게임당 314.5보',
      tips: [
        '복식은 짧은 랠리를 자주 칩니다 — 6~10초 고빈도로, 여자복식이면 10~12초로 늘려 지속력을 같이 챙기세요.',
        '세트 사이 45~60초를 지키고, 단식 겸업이면 단식 훈련 뒤에는 회복을 하루 더 두세요.'
      ]
    }
  };

  /* 급수별 반복 수 — 같은 기준이라도 구수는 급수에 맞춰 */
  var LOAD_REPS = {
    '단식': ['8~10구 × 2~3세트', '8~10구 × 3세트', '10~12구 × 3세트', '10~15구 × 3세트', '12~15구 × 4세트', '15구 × 4세트', '15구 × 4세트'],
    '남자복식': ['15구 × 2~3세트', '15구 × 3세트', '20구 × 3세트', '20~25구 × 3세트', '25구 × 4세트', '30구 × 4세트', '30구 × 4세트'],
    '혼합복식': ['15구 × 2~3세트', '15구 × 3세트', '20구 × 3세트', '20~25구 × 3세트', '25구 × 4세트', '30구 × 4세트', '30구 × 4세트'],
    '여자복식': ['12구 × 2~3세트', '12~15구 × 3세트', '15~20구 × 3세트', '20구 × 3세트', '20~25구 × 4세트', '25구 × 4세트', '25구 × 4세트'],
    '복식': ['15구 × 2~3세트', '15구 × 3세트', '20구 × 3세트', '20~25구 × 3세트', '25구 × 4세트', '30구 × 4세트', '30구 × 4세트']
  };

  function disciplineKey(discipline) {
    var s = String(discipline == null ? '' : discipline).replace(/\s+/g, '');
    if (!s) return '복식';
    if (s.indexOf('혼합') >= 0 || s.indexOf('혼복') >= 0) return '혼합복식';
    if (s.indexOf('여자') >= 0 || s.indexOf('여성') >= 0 || s.indexOf('여복') >= 0) return '여자복식';
    if (s.indexOf('남자') >= 0 || s.indexOf('남성') >= 0 || s.indexOf('남복') >= 0) return '남자복식';
    if (s.indexOf('단식') >= 0) return '단식';
    return '복식';
  }

  /* disciplineLoadGuide(discipline, level)
   *   → 주력 종목의 랠리 길이·일:휴식 비율·심박·셔틀콕 연속 받기 기준을 급수에 맞춰 */
  function disciplineLoadGuide(discipline, level) {
    var key = disciplineKey(discipline);
    var box = LOAD_GUIDE[key] || LOAD_GUIDE['복식'];
    var tier = tierOf(level);
    var idx = tier >= 0 ? tier : 2;
    var reps = (LOAD_REPS[key] || LOAD_REPS['복식'])[idx];
    var levelNote = tier >= 0 && tier <= 1
      ? '급수가 낮을 때는 구수보다 정확한 스플릿 스텝·복귀부터'
      : tier >= 4
        ? '구수를 늘리되 세트 사이 회복 시간은 그대로 두세요'
        : '세트 수보다 랠리 길이를 지키는 게 먼저예요';
    return {
      discipline: key,
      label: key,
      rally: box.rally,
      workRest: box.workRest,
      drill: box.drill,
      reps: reps,
      heart: box.heart,
      steps: box.steps,
      tips: box.tips.slice(),
      levelNote: levelNote,
      source: LOAD_SRC,
      sourceShort: LOAD_SRC_SHORT,
      stats: LOAD_STATS
    };
  }

  /* ---------- 실전 선수 오프코트 루틴 ----------
   * 체전 1등 선수 현장 기준(사용자가 직접 관찰해 알려 준 루틴)을 일반화한 순서입니다.
   *   코트 날: 밴드 보강 + 스트레칭 → 본운동 → 마무리 스트레칭
   *   웨이트 날: 가벼운 실내 자전거 20분(예열) → 스트레칭 → 본 웨이트 → 마무리 폼롤러 30분
   *   지구력: 무릎 착지 충격이 적은 실내 자전거 40분 빠르게
   * 실명은 쓰지 않고 '체전 1등 선수 현장 기준'으로만 부릅니다. */
  var OFFCOURT = {
    title: '실전 선수 오프코트 루틴',
    note: '체전 1등 선수 현장에서 굳어진 순서예요. 코트에 들어가기 전에 몸을 만들고, 끝나면 반드시 정리하고 나옵니다.',
    source: '체전 1등 선수 현장 루틴 기록(2026-11-20) · 스포츠의학 회복 원칙',
    court: {
      key: 'court',
      title: '코트 훈련 날',
      order: '밴드 보강 + 스트레칭 → 본운동 → 마무리 스트레칭',
      steps: [
        {
          name: '밴드 보강 + 스트레칭', min: 15,
          how: '어깨 밴드 돌리기 · 발목 밴드 · 엉덩이 스트레칭으로 몸을 먼저 만듭니다. 코트에 들어가자마자 폼이 나오게 하는 단계예요.'
        },
        {
          name: '본운동 (코트 훈련)', min: 0,
          how: '랠리 · 드릴 · 게임은 계획한 볼륨대로. 자세가 무너지는 순간이 오면 세트 수를 먼저 줄입니다.'
        },
        {
          name: '마무리 스트레칭', min: 10,
          how: '허벅지 앞 · 뒤, 종아리, 가슴 · 어깨를 30초씩. 코트에서 바로 나오지 않고 여기서 끝내야 다음 날 다리가 가볍습니다.'
        }
      ]
    },
    weight: {
      key: 'weight',
      title: '웨이트 보강 날',
      order: '가벼운 실내 자전거 20분 → 스트레칭 → 본 웨이트 → 마무리 폼롤러 30분',
      steps: [
        {
          name: '가벼운 실내 자전거 20분', min: 20,
          how: '본 웨이트 전 예열. 무릎과 엉덩이가 데워진 뒤에 무게를 잡습니다(찬 몸으로 시작하면 무릎이 먼저 아픕니다).'
        },
        {
          name: '스트레칭', min: 10,
          how: '엉덩이 · 허벅지 뒤 · 가슴을 풀어 스쿼트와 벤치 자세를 먼저 만듭니다.'
        },
        {
          name: '본 웨이트', min: 50,
          how: '불가리안 스플릿 스쿼트(양손 덤벨 · 뒷발 받침대 · 뒷무릎이 바닥아래까지 깊이) → 스쿼트 → 레그 익스텐션 → 벤치프레스 → 턱걸이 순서로.',
          moves: ['불가리안 스플릿 스쿼트 (양손 덤벨 · 뒷발 받침대 · 뒷무릎 아래까지 깊게)', '스쿼트', '레그 익스텐션', '벤치프레스', '턱걸이']
        },
        {
          name: '마무리 폼롤러 30분', min: 30,
          how: '허벅지 앞 · 옆, 종아리, 등 · 어깨를 폼롤러로 30분 천천히. 뭉친 근육을 풀고 회복을 여기서 끝내고 나옵니다.'
        }
      ]
    },
    core: {
      title: '코어 · 허리 보강',
      when: '웨이트 날 본 웨이트 뒤에 3종, 코트 날은 바닥에서 1~2세트만',
      items: [
        {
          name: '행잉 레그 레이즈', sets: '20회 × 3세트',
          how: '철봉 · 바 위에 매달려 다리를 듭니다. 몸이 흔들리면 허리로 들지 말고 배에 힘을 주고 내려 주세요.'
        },
        {
          name: '다리 걸고 윗몸 · 복근 올리기', sets: '20회 × 3세트',
          how: '디클라인 벤치 · 다리를 고정하고 윗몸(복근)을 올립니다. 목이 아니라 배로 올라가는 느낌으로.'
        },
        {
          name: '백 익스텐션', sets: '15회 × 3세트',
          how: '다리를 고정하고 허리만 천천히 들었다 내립니다. 스매시 · 하이클리어 뒤 허리를 받쳐 주는 보강이에요.'
        }
      ]
    },
    endurance: {
      title: '무릎 충격 줄인 지구력',
      min: 40,
      how: '달리기 대신 실내 자전거 40분을 빠르게. 착지 충격이 적어 무릎이 예민한 주에도 지구력을 올릴 수 있습니다.',
      when: '코트 · 웨이트가 없는 날이나 주 1회 보강으로'
    }
  };

  /* offcourtRoutine(discipline)
   *   → 코트 훈련 날 · 웨이트 보강 날 순서 + 무릎 충격 줄인 지구력 보강
   * 같은 입력이면 같은 결과(순수 함수) — 카드가 다시 그려져도 흔들리지 않게 매번 새 객체로 돌려줍니다. */
  function offcourtRoutine(discipline) {
    var key = disciplineKey(discipline);
    function copyDay(d) {
      return {
        key: d.key, title: d.title, order: d.order,
        steps: d.steps.map(function (s) {
          var step = { name: s.name, min: s.min, how: s.how };
          if (s.moves) step.moves = s.moves.slice();
          return step;
        })
      };
    }
    var note = key === '단식'
      ? '단식은 앞뒤 이동이 많아 웨이트 날 하체(불가리안 스플릿 스쿼트 · 스쿼트) 비중을 조금 더 두세요.'
      : '복식은 짧은 랠리를 자주 치니 코트 날에도 밴드 보강과 폼롤러 회복을 빠뜨리지 마세요.';
    return {
      title: OFFCOURT.title,
      note: OFFCOURT.note,
      discipline: key,
      disciplineNote: note,
      days: [copyDay(OFFCOURT.court), copyDay(OFFCOURT.weight)],
      core: {
        title: OFFCOURT.core.title,
        when: OFFCOURT.core.when,
        items: OFFCOURT.core.items.map(function (it) {
          return { name: it.name, sets: it.sets, how: it.how };
        })
      },
      endurance: {
        title: OFFCOURT.endurance.title, min: OFFCOURT.endurance.min,
        how: OFFCOURT.endurance.how, when: OFFCOURT.endurance.when
      },
      summary: '코트 날 3단계 · 웨이트 날 4단계 · 코어 3종 · 자전거 40분',
      source: OFFCOURT.source
    };
  }

  /* ---------- 자기 강도 조절 (선수 본인이 브레이크를 잡는다) ----------
   * 열정으로 끝까지 밀어붙이다 자세가 무너지면 그게 부상으로 이어집니다.
   * 코치·앱이 대신 정해 주는 게 아니라, 선수 스스로 한 단계 낮추는 판단을 하도록 문장으로 짚어 줍니다. */
  var SELF_PACE = {
    label: '자기 강도 조절',
    rule: '강도는 결국 선수 본인이 조절해야 합니다. 열정으로 끝까지 밀어붙이다 자세가 깨지면 그게 부상의 시작이에요.',
    brake: '무리해서 끝까지 밀어붙이면 자세가 깨져 다칠 수 있으니, 오늘은 선수 스스로 강도를 한 단계 낮춰 폼과 회복을 챙기세요.',
    caution: '오늘은 자세가 무너지는 순간이 오면 세트를 줄이세요. 강도는 끝까지 올리는 게 아니라 다음 날 몸까지 보고 정하는 겁니다.',
    keep: '지금 컨디션이면 계획한 강도로 가도 됩니다. 한 세트라도 폼이 깨지면 그 자리에서 낮추는 건 선수 본인 몫이에요.'
  };

  /* ---------- 통증 중단 기준 (bm-v1.53.0) ----------
   * 체전 1등 선수가 직접 말한 기준입니다:
   *   "아프다는 느낌이 들면 바로 쉬고 상태를 보는 게 최고라 생각해. 조금 아프더라도."
   * 그래서 앱은 '가벼우면 한 세트만 더'처럼 애매하게 넘기지 않고,
   * 조금이라도 아프면 그 자리에서 멈추는 기준을 먼저 말합니다. */
  var PAIN_RULE = {
    label: '통증 중단 기준',
    stop: '조금이라도 아픈 느낌이 들면 바로 코트를 멈추고 쉬면서 상태를 보는 게 제일 안전해요.',
    short: '조금 아파도 바로 멈추고 쉬기',
    next: '내일은 그 부위가 아침에 어떤지 먼저 보고, 괜찮을 때만 가볍게 시작하세요.',
    source: '체전 1등 선수 현장 기준(2026-11-22) — 조금 아프더라도 바로 쉬고 상태 보기'
  };

  /* ---------- 통증 부위에 부담 없는 드릴 (bm-v1.72.0) ----------
   * "무릎 쉬기"라고 안내해 놓고 바로 아래에서 육각 풋워크(30초×5세트)를 추천하던
   * 모순을 없앱니다(2026-11-25 06시 점검).
   *   · 하체 통증(무릎·발목 등) → 다리를 쓰지 않는 상체·스트레칭·회복으로 바꿉니다.
   *   · 상체 통증(어깨·팔꿈치 등) → 머리 위·팔을 많이 쓰는 드릴만 빼고 안전한 드릴로 채웁니다.
   * 드릴 이름과 설명에 이 낱말이 있으면 그 부위에 부담이 큰 동작으로 봅니다. */
  var PAIN_LOAD_WORDS = {
    '무릎': ['풋워크', '스텝', '점프', '착지', '런지', '섀도', '전후', '좌우', '수비', '로테이션'],
    '발목': ['풋워크', '스텝', '점프', '착지', '런지', '섀도', '전후', '좌우', '수비'],
    '아킬레스건': ['풋워크', '스텝', '점프', '착지', '런지', '섀도', '전후', '좌우'],
    '종아리': ['풋워크', '스텝', '점프', '착지', '섀도', '전후'],
    '허벅지': ['풋워크', '스텝', '점프', '착지', '런지', '섀도'],
    '고관절': ['풋워크', '스텝', '점프', '착지', '런지', '섀도'],
    '허리': ['점프', '착지', '스매시', '섀도'],
    '어깨': ['스매시', '클리어', '킬', '리프트', '서브'],
    /* 2026-12-24 06:00 점검 — 팔꿈치 통증 날 '추천 드릴' 2번에 손목·전완을 빠르게 트는 '리시브 반응 훈련'이
     * 그대로 남아 안내("부담 큰 드릴 1개를 빼고")와 목록이 어긋났습니다. 스매시·드라이브·클리어 말고도
     * 전완에 부담을 싣는 리시브·리프트·킬·푸시·손목 스냅·스윙 드릴까지 팔꿈치 부담으로 봅니다. */
    '팔꿈치': ['스매시', '드라이브', '클리어', '리시브', '리프트', '킬', '푸시', '손목', '스윙'],
    /* 2026-12-24 18:00 점검 — 손목 통증 날 '추천 드릴' 안내("부담 큰 드릴을 빼고")와 달리
     * 손목 스냅·전완을 많이 쓰는 드롭·리시브·스윙 드릴이 그대로 남았습니다. 드롭 낙하 지점·리시브
     * 반응처럼 손목을 비트는 동작까지 손목 부담으로 봅니다. */
    '손목': ['스매시', '드라이브', '헤어핀', '푸시', '킬', '드롭', '리시브', '스윙', '스냅', '전완', '커트', '슬라이스', '백핸드', '클리어'],
    '손가락': ['스매시', '드라이브', '헤어핀', '푸시']
  };
  var PAIN_LOWER_AREAS = ['무릎', '발목', '아킬레스건', '종아리', '허벅지', '고관절', '발', '정강이'];
  var PAIN_UPPER_AREAS = ['어깨', '팔꿈치', '손목', '손가락', '팔', '가슴', '등'];

  /* 통증이 있을 때 대신 넣는 드릴 — 부위에 부담을 싣지 않는 것만 */
  var PAIN_SAFE_DRILLS = {
    lower: [
      { name: '앉아서 상체 스트록 폼', method: '의자에 앉아 어깨 회전과 라켓 펴기만 반복합니다. 무릎·발목에 체중을 싣지 않아요.', sets: '10분 · 2세트', point: '아픈 다리는 그대로 두고 상체만' },
      { name: '통증 부위 가벼운 스트레칭', method: '오늘 아픈 부위 주변을 아프지 않은 범위까지만 30초씩 천천히 늘립니다.', sets: '30초 × 2', point: '조금이라도 아프면 바로 멈추기' },
      { name: '회복 · 냉온 찜질 가이드', method: '오늘은 코트 대신 붓기가 있으면 15분 냉찜질, 2주 넘게 이어지면 병원에 다녀오세요.', sets: '15분', point: '쉬는 날도 훈련이에요' }
    ],
    upper: [
      { name: '하체 풋워크 6방향', method: '라켓을 내려놓고 발놀림만 합니다. 어깨·팔에 힘을 싣지 않아요.', sets: '30초 × 3세트', point: '상체는 편하게, 발만 빠르게' },
      { name: '코어 · 호흡 정리', method: '누워서 무릎을 굽혀 허리를 바닥에 붙이고 호흡합니다. 팔을 쓰지 않아요.', sets: '10분', point: '허리는 바닥에 붙이고 천천히' },
      { name: '통증 부위 가벼운 스트레칭', method: '아픈 부위는 아프지 않은 범위까지만 30초씩 천천히 늘립니다.', sets: '30초 × 2', point: '조금이라도 아프면 바로 멈추기' }
    ],
    both: [
      { name: '통증 부위 가벼운 스트레칭', method: '아픈 부위는 아프지 않은 범위까지만 30초씩 천천히 늘립니다.', sets: '30초 × 2', point: '조금이라도 아프면 바로 멈추기' },
      { name: '호흡 정리 · 회복 10분', method: '앉거나 누워서 긴 호흡으로 몸을 낮춥니다. 오늘은 회복이 먼저예요.', sets: '10분', point: '숨을 끝까지 내쉬기' },
      { name: '회복 · 냉온 찜질 가이드', method: '붓기가 있으면 15분 냉찜질, 2주 넘게 이어지면 병원에 다녀오세요.', sets: '15분', point: '쉬는 날도 훈련이에요' }
    ]
  };

  function painAreaKind(areas) {
    var lower = false, upper = false;
    (areas || []).forEach(function (a) {
      if (PAIN_LOWER_AREAS.indexOf(a) >= 0) lower = true;
      else if (PAIN_UPPER_AREAS.indexOf(a) >= 0) upper = true;
    });
    if (lower && upper) return 'both';
    if (lower) return 'lower';
    if (upper) return 'upper';
    return 'lower';   /* 모르는 부위는 다리를 쓰지 않는 쪽으로 안전하게 */
  }

  function drillLoadHit(drill, words) {
    var text = String((drill && drill.name) || '') + ' ' + String((drill && drill.method) || '');
    for (var i = 0; i < words.length; i++) if (words[i] && text.indexOf(words[i]) >= 0) return words[i];
    return '';
  }

  /* ---------- 컨디션 1~2점('회복이 먼저') 날의 드릴 (2026-11-30) ----------
   * 접속 점검 지적: 컨디션 1~2점으로 저장하면 위쪽은 '회복 (20분 가볍게)'인데
   * 바로 아래 추천 드릴에 '육각 풋워크(30초 × 5세트)' 같은 고강도가 그대로 떴습니다.
   *  · 고강도·점프·인터벌·풋워크 드릴을 빼고, 가벼운 기술 점검·가동성·호흡 세 가지로 바꿉니다.
   *  · 드릴을 바꿨으면 왜 바꿨는지 화면에 한 줄로 같이 알려 줍니다(painSafeDrills와 같은 방식). */
  var REST_DRILLS = [
    { name: '가벼운 랠리 감각 깨우기', method: '코트 반쪽에서 파트너와 천천히 주고받기만 합니다. 힘을 빼고 셔틀콕을 정면에 맞히는 데만 집중해요.', sets: '10분', point: '세게 치지 않기 — 감각만' },
    { name: '어깨·전완 가벼운 스트레칭', method: '라켓 없이 어깨 돌리기·전완 늘리기를 아프지 않은 범위에서 천천히 합니다.', sets: '30초 × 3', point: '숨을 참지 않고 천천히' },
    { name: '호흡 정리 · 발목 가동성', method: '의자에 앉아 발목을 돌리고, 코로 들이쉬고 입으로 길게 내삭는 호흡을 합니다.', sets: '8분', point: '오늘은 쉬는 것도 훈련' }
  ];
  var REST_LOAD_WORDS = ['풋워크', '육각', '인터벌', '점프', '스매시', '연속', '전력', '셔틀런', '버피', '달리기'];

  function restDayDrills(drills, cond, level) {
    var out = { drills: (drills || []).slice(), note: '', swapped: [], mode: '' };
    var band = (BM.domain && BM.domain.condBandOf) ? BM.domain.condBandOf(cond) : null;
    if (!band || band.id !== 'rest') return out;
    out.swapped = (drills || []).filter(function (d) { return drillLoadHit(d, REST_LOAD_WORDS); })
      .map(function (d) { return d.name; });
    out.drills = REST_DRILLS.map(function (d) {
      return { name: d.name, level: level || LEVEL_FALLBACK, method: d.method, sets: d.sets, point: d.point };
    });
    out.note = '컨디션 ' + band.min + '~' + band.max + '점(회복 우선)이라 고강도 대신 회복·가벼운 기술 점검 3가지로 바꿨어요.';
    out.mode = 'rest';    /* bm-v1.135.0 — 화면이 '회복 우선 날'로 접힘을 줄일 수 있게 */
    return out;
  }

  /* 통증 부위 → 부담 없는 드릴 3개 + 화면에 쓸 안내 한 줄 */
  function painSafeDrills(drills, areas, level) {
    var list = U.uniq((areas || []).filter(Boolean));
    var out = { drills: (drills || []).slice(), note: '', swapped: [], mode: '' };
    if (!list.length) return out;
    var kind = painAreaKind(list);
    var words = [];
    list.forEach(function (a) { words = words.concat(PAIN_LOAD_WORDS[a] || []); });
    if (!words.length) words = ['점프', '착지', '풋워크'];

    /* 하체 통증이면 다리를 쓰는 드릴을 통째로 빼고 상체·스트레칭·회복으로 바꿉니다 */
    if (kind === 'lower' || kind === 'both') {
      var safe = PAIN_SAFE_DRILLS[kind].map(function (d) {
        return { name: d.name, level: level || LEVEL_FALLBACK, method: d.method, sets: d.sets, point: d.point, safeFor: list.slice() };
      });
      out.drills = safe;
      out.swapped = (drills || []).filter(function (d) { return drillLoadHit(d, words); }).map(function (d) { return d.name; });
      out.note = list.join('·') + ' 통증이 있어 오늘 추천 드릴은 ' + list.join('·') +
        '에 부담이 큰 동작 대신 상체·스트레칭·회복 3가지로 바꿨어요.';
      out.mode = 'pain';   /* bm-v1.135.0 — 다리를 쓰지 않는 날: 기술 드릴 안내·기술 접힘을 감춥니다 */
      return out;
    }

    /* 상체 통증이면 머리 위·팔을 많이 쓰는 드릴만 빼고 나머지로 채웁니다 */
    var kept = [];
    var dropped = [];
    (drills || []).forEach(function (d) {
      if (drillLoadHit(d, words)) dropped.push(d.name); else kept.push(d);
    });
    var topUp = PAIN_SAFE_DRILLS.upper.map(function (d) {
      return { name: d.name, level: level || LEVEL_FALLBACK, method: d.method, sets: d.sets, point: d.point, safeFor: list.slice() };
    });
    topUp.forEach(function (d) {
      if (kept.length < 3 && !kept.some(function (x) { return x.name === d.name; })) kept.push(d);
    });
    out.drills = kept.slice(0, 3);
    out.swapped = dropped;
    if (dropped.length) {
      out.note = list.join('·') + ' 통증이 있어 ' + list.join('·') + '에 부담이 큰 드릴 ' + dropped.length +
        '개를 빼고, 부담 없는 드릴로 채웠어요.';
    }
    return out;
  }

  /* ---------- 피로가 쌓인 날의 점프 스매시 전환 (bm-v1.83.0) ----------
   * [CHENG24] 배드민턴 동작으로 피로를 유도하자 수직 점프 높이가 약 3~4cm 낮아지고
   *   내려앉는 구간의 하강 가속도(=착지 충격)가 커졌습니다. 화면에는 눈금·용어 없이
   *   "점프가 낮아지고 착지 충격이 커진다"는 쉬운 말로만 쓰고, 수치는 stats에 담습니다.
   * 조건: 점프·스매시를 오늘 고르거나 추천했는데 (1) 컨디션 4 이하  (2) 최근 3일 안에
   *   강도 8 이상 훈련이 2번 이상  (3) 주간 부하 급증 — 셋 중 하나라도 해당할 때.
   * 이미 다리 통증으로 멈춘 날은 통증 중단 기준이 먼저라 이 카드를 켜지 않습니다. */
  var FATIGUE_JUMP = {
    label: '피로 점프 전환',
    title: '피로할 때 점프 스매시',
    lowCond: 4,
    hardIntensity: 8,
    recentDays: 3,
    recentHard: 2,
    jumpPick: ['스매시', '점프'],
    jumpLoad: ['점프 착지', '점프 스매시', '연속 스매시', '점프'],
    reasonLow: '몸이 피로하면 점프가 평소보다 낮아지고 착지할 때 무릎·발목 충격이 커져요. 후반엔 연속 점프 스매시 대신 네트 앞 짧은 볼과 안정적인 풋워크 위주로 전환하세요.',
    reasonLoad: '요 며칠 센 훈련이 이어져 다리에 피로가 쌓였어요. 이 상태에선 점프가 평소보다 낮아지고 착지할 때 무릎·발목 충격이 커져요. 후반엔 연속 점프 스매시 대신 네트 앞 짧은 볼과 안정적인 풋워크 위주로 전환하세요.',
    note: '오늘은 피로가 쌓여 점프 드릴 대신 네트 앞·스텝 드릴로 바꿨어요.',
    rehab: '오늘 후반은 연속 점프 스매시 대신 네트 앞 짧은 볼·낮은 스텝으로 바꾸기',
    chainStretch: '허벅지 뒤 스트레칭 30초 × 좌우 2 + 사이드 플랭크 좌우 같은 시간 20초 × 2',
    thresholds: [
      '피곤해지면 점프 높이가 3~4cm쯤 줄고, 내려앉을 때 다리에 걸리는 충격은 오히려 커져요',
      '그래서 점프가 낮아진 만큼 세게 치려고 더 힘을 쓰다 착지가 딱딱해지기 쉬워요',
      '피로한 후반일수록 점프 스매시를 몰아 치기보다 네트 앞 짧은 볼과 발놀림으로 점수를 만드는 게 안전해요'
    ],
    checks: [
      { name: '오늘 점프가 가볍게 되는지', how: '코트 오기 전 제자리 점프 3번을 해 보세요. 발이 바닥에서 떨어지는 높이가 평소보다 낮거나 착지할 때 ‘쿵’ 하고 무릎·발목이 찌릿하면 오늘은 점프 스매시를 줄이세요.' },
      { name: '마지막 세트 착지 소리', how: '후반으로 갈수록 착지 소리가 커지거나 무릎이 안쪽으로 모이면 그 세트에서 점프 스매시를 멈추고 네트 앞으로 바꾸세요.' },
      { name: '다리 무거움 확인', how: '계단 한 층을 올라가 봤을 때 허벅지가 평소보다 무겁게 느껴지면 오늘은 점프 개수를 절반으로 잡으세요.' }
    ],
    guides: [
      { name: '네트 앞 짧은 볼로 전환', how: '헤어핀·푸시를 번갈아 10분. 점프 없이 발만 살짝 뜨는 스텝으로 자리를 잡습니다.' },
      { name: '낮은 스텝 6방향', how: '뛰어오르지 않고 한 발씩 내디디는 낮은 스텝으로 6방향을 돕니다. 30초 × 3세트.' },
      { name: '드라이브 랠리로 감각 유지', how: '서서 드라이브만 3분씩 2번. 점프 없이 랠리 감각과 코스 보는 눈을 유지합니다.' }
    ],
    drills: [
      { name: '네트 앞 헤어핀·푸시 번갈아', method: '점프 없이 네트 앞에서 헤어핀과 푸시를 번갈아 놓습니다. 발은 바닥에서 살짝만 뜨는 스텝으로.', sets: '10분 · 2세트', point: '무릎·발목 충격 없이 손끝 감각만' },
      { name: '낮은 스텝 6방향 (점프 없이)', method: '한 발씩 내디디는 낮은 스텝으로 6방향을 돕니다. 뛰어오르지 않아요.', sets: '30초 × 3세트', point: '발이 바닥에서 뜨지 않게' },
      { name: '드라이브 랠리 3분', method: '서서 드라이브만 주고받기. 힘을 빼고 코스를 먼저 봅니다.', sets: '3분 × 2', point: '점프 없이 랠리 감각 유지' }
    ],
    stats: { jumpDropCm: 4, jumpDropCmMin: 3, squatAccelUp: 1.03, pJump: 0.01, pSquat: 0.05 },
    source: 'Cheng et al., Sports Health 17(1):126-134, 2024 (DOI: 10.1177/19417381241245908)',
    sourceShort: '참고 논문 · Cheng 2024 Sports Health (피로 뒤 점프 높이 3~4cm↓ · 착지 충격↑)'
  };

  /* fatigueJump(cond, weakSkills, ctx)
   *   ctx: { intensity, load, recentHard, pain }
   *   → { on, level:'low'|'load', label, title, reason, thresholds, checks, guides, drills, stats, source }
   * 무작위 없음 — 같은 입력이면 항상 같은 결과(순수 함수). */
  function fatigueJump(cond, weakSkills, ctx) {
    ctx = ctx || {};
    var c = cond == null ? null : Number(cond);
    var weak = weakSkills || [];
    var low = c != null && c <= FATIGUE_JUMP.lowCond;
    var recentHard = ctx.recentHard == null ? 0 : Number(ctx.recentHard);
    var zone = (ctx.load && ctx.load.zone) || '';
    var many = recentHard >= FATIGUE_JUMP.recentHard || zone === 'spike';
    var jumps = FATIGUE_JUMP.jumpPick.some(function (w) { return weak.indexOf(w) >= 0; });
    var lowerPain = (ctx.pain || []).some(function (p) { return PAIN_LOWER_AREAS.indexOf(p) >= 0; });
    var on = jumps && (low || many) && !lowerPain;
    return {
      on: on,
      level: low ? 'low' : (many ? 'load' : ''),
      label: FATIGUE_JUMP.label,
      title: FATIGUE_JUMP.title,
      reason: on ? (low ? FATIGUE_JUMP.reasonLow : FATIGUE_JUMP.reasonLoad) : '',
      note: FATIGUE_JUMP.note,
      thresholds: FATIGUE_JUMP.thresholds.slice(),
      checks: FATIGUE_JUMP.checks.map(function (x) { return { name: x.name, how: x.how }; }),
      guides: FATIGUE_JUMP.guides.map(function (x) { return { name: x.name, how: x.how }; }),
      drills: FATIGUE_JUMP.drills.map(function (x) {
        return { name: x.name, level: LEVEL_FALLBACK, method: x.method, sets: x.sets, point: x.point };
      }),
      stats: FATIGUE_JUMP.stats,
      source: FATIGUE_JUMP.source,
      sourceShort: FATIGUE_JUMP.sourceShort,
      recentHard: recentHard
    };
  }

  /* 점프·스매시 드릴을 네트 앞·스텝 드릴로 하나씩 바꿉니다(개수는 그대로 3개).
   * 통증 때문에 이미 통째로 바뀐 날(painSafeDrills)에는 바꿀 것이 없어 그대로 돌려줍니다. */
  function jumpSafeDrills(drills, level) {
    var list = (drills || []).slice();
    var out = { drills: [], swapped: [], note: '' };
    var pool = FATIGUE_JUMP.drills.map(function (d) {
      return { name: d.name, level: level || LEVEL_FALLBACK, method: d.method, sets: d.sets, point: d.point };
    });
    var pi = 0;
    list.forEach(function (d) {
      if (drillLoadHit(d, FATIGUE_JUMP.jumpLoad)) {
        out.swapped.push(d.name);
        if (pool[pi]) out.drills.push(pool[pi++]);
      } else {
        out.drills.push(d);
      }
    });
    while (out.drills.length < list.length && pool[pi]) out.drills.push(pool[pi++]);
    if (out.swapped.length) out.note = FATIGUE_JUMP.note;
    return out;
  }

  /* ---------- 족저근막 가드 날의 추천 드릴·처방 충돌 정리 (2026-12-26 06:00 점검) ----------
   * 카드엔 "점프 스매시·깊은 런지·연속 스플릿 스텝 제외"라고 해 두고, 위 '추천 드릴'엔
   * '스매시 임팩트 반복'·'육각 풋워크', '저장된 처방'엔 '점프 착지 5회'·'점프 최고점 스매시'가
   * 그대로 남았습니다. 족저근막 가드(pain·acute·저컨디션 light)가 켜진 날은 그 동작이 들어간
   * 드릴을 빼고 마사지볼·가벼운 단족근·스트레칭으로 바꿉니다. */
  var PLANTAR_GUARD_LOAD = ['점프', '스매시', '런지', '스플릿', '풋워크', '착지', '섀도', '사다리', '전후 스텝'];
  var PLANTAR_SAFE_DRILLS = [
    { name: '마사지볼 이완 — 발바닥 30초 × 2회', sets: '30초 × 2', point: '통증 3/10 이하로만',
      method: '마사지볼을 발바닥에 두고 체중을 실어 앞뒤로 천천히 굴리며 풉니다. 통증이 3/10을 넘으면 그 자리에서 멈추세요.' },
    { name: '가벼운 단족근(Short Foot) — 앉아서 발 아치 들기', sets: '5초 × 8회 × 2세트', point: '발가락은 구부리지 말고 아치만',
      method: '의자에 앉아 발가락을 구부리지 말고 발바닥 아치를 살짝 들어 올려 5초 버티기 8회 × 2세트. 통증이 3/10을 넘으면 멈추세요.' },
    { name: '종아리·발바닥 스트레칭 20초 × 좌우 2회', sets: '20초 × 좌우 2회', point: '아프지 않은 범위까지',
      method: '벽에 손을 대고 종아리와 발바닥을 부드럽게 늘립니다. 붓기·보행 파행이 있으면 멈추고 진료를 먼저 받으세요.' }
  ];
  var PLANTAR_SAFE_WARMUP = [
    '발바닥 준비 — 마사지볼 발바닥 30초 × 2회 + 벽 짚고 종아리 스트레칭 20초 × 좌우 2회',
    '제자리 발목 돌리기 10회씩 + 팔·어깨 돌리기(앞뒤 10회씩)'
  ];
  function plantarGuardActive(guide) {
    return !!(guide && guide.on && guide.guarded && guide.level !== 'prevent');
  }
  function plantarGuardDrills(drills, level) {
    var list = (drills || []).slice();
    var out = { drills: [], swapped: [], note: '' };
    var pool = PLANTAR_SAFE_DRILLS.map(function (d) {
      return { name: d.name, level: level || LEVEL_FALLBACK, method: d.method, sets: d.sets, point: d.point };
    });
    var pi = 0;
    list.forEach(function (d) {
      if (drillLoadHit(d, PLANTAR_GUARD_LOAD)) {
        out.swapped.push(d.name);
        if (pool[pi]) out.drills.push(pool[pi++]);
      } else {
        out.drills.push(d);
      }
    });
    while (out.drills.length < list.length && pool[pi]) out.drills.push(pool[pi++]);
    if (out.swapped.length) {
      out.note = '족저근막 가드 — 점프 스매시·깊은 런지·연속 스플릿 스텝에 부담이 큰 드릴 ' + out.swapped.length +
        '개를 빼고, 마사지볼·가벼운 단족근·스트레칭으로 바꿨어요.';
    }
    return out;
  }
  /* 저장된 처방(회복·웜업)에서 금지 동작을 그대로 권하는 줄을 걸러 냅니다.
   * "…는 제외·빼고·대신·중단"처럼 빼라는 안내 문장은 남깁니다. */
  var PLANTAR_CARE_BAN = /점프\s*착지|점프\s*스매시|점프\s*최고점|스매시\s*임팩트|연속\s*스매시|전위\s*런지|깊은\s*(?:전위\s*)?런지|런지\s*워크|스플릿\s*스텝|스플릿스텝|스플릿\s*타이밍|육각\s*풋워크|풋워크|섀도\s*배드민턴|전후\s*스텝|스텝\s*사다리/;
  function plantarCareConflict(line) {
    var s = String(line || '');
    if (!PLANTAR_CARE_BAN.test(s)) return false;
    return !/제외|빼고|대신|중단|쉬세요|쉬고|하지 않|멈추|말기|줄이/.test(s);
  }

  /* ---------- 실전 감각연습 + 오후 보강 웨이트 (bm-v1.68.0) ----------
   * 체전 1등 선수 현장에서 하던 하루를 그대로 옮겼습니다(사용자 제보·승인 2026-11-24).
   *   오전 코트: 몸풀기(양쪽 약 5분) → 2대1 감각연습 30분 → 뒷코트 감각연습 10분 = 약 45~50분
   *   오후 웨이트: 코어·허리 → 하체 → 상체·팔
   * 코트에서 쓰는 줄임말(2대1·뒷사각·백익스텐션…)은 처음 보는 사람도 알아듣게
   * 쉬운 말과 짧은 설명을 함께 적습니다. 실명은 쓰지 않고 '체전 1등 선수 현장 기준'으로만 부릅니다. */
  var SENSE = {
    title: '실전 감각연습 + 오후 보강 웨이트',
    note: '코트에서 손끝 감각을 깨운 뒤, 오후에는 몸을 받쳐 주는 보강을 하는 하루예요. 적힌 순서대로 하면 됩니다.',
    source: '체전 1등 선수 현장 훈련 기록(2026-11-24) · 스포츠의학 부상 예방 원칙',
    court: {
      title: '오전 · 코트 실전 감각연습',
      total: '약 45~50분',
      order: '몸풀기 5분 → 2대1 감각연습 30분 → 뒷코트 감각연습 10분',
      blocks: [
        {
          name: '몸풀기 — 손끝 감각 깨우기', min: 5, sides: '양쪽 약 5분',
          how: '네트 앞(헤어핀)부터 뒤쪽(드롭·스매시)까지 거리감을 깨우는 몸풀기예요. 드롭과 헤어핀을 번갈아 친 뒤, 마지막에는 드롭 · 헤어핀 · 스매시를 끊지 않고 이어서 쳐 보세요.',
          point: '힘으로 치는 단계가 아니라, 라켓에 공이 맞는 느낌(손끝 감각)과 발 디딤(스텝)을 먼저 깨우는 단계예요.'
        },
        {
          name: '2대1 감각연습 (두 명이 한 사람에게)', min: 30,
          how: '두 명이서 한 사람에게 공을 몰아줘 빠른 템포를 익히는 연습이에요. 공을 받는 사람은 빠른 공 속에서도 라켓면(공이 맞는 면)과 타점(공을 맞는 높이)을 매번 되새깁니다.',
          parts: [
            { name: '숏드라이브 10분', how: '네트 앞에서 짧게 주고받기. 손목을 많이 쓰지 않고 라켓면만 세워 방향을 바꿔요.' },
            { name: '드라이브 10분', how: '한 걸음 뒤에서 빠르게 주고받기. 공이 떨어지기 전에 맞히는 감각을 익혀요.' },
            { name: '드롭 10분', how: '뒤에서 네트 앞으로 살짝 떨어뜨리기. 세게 치지 않아도 상대가 잡기 어렵게 떨어지는 감각이에요.' }
          ],
          point: '세 가지 모두 목표는 하나예요. 빠른 템포에서도 라켓면과 타점이 흔들리지 않기. 중간에 자세가 무너지면 10초 쉬고 다시 시작하세요.'
        },
        {
          name: '뒷코트(뒷사각) 감각연습', min: 10,
          how: '코트 뒤쪽 양 모서리(왼쪽·오른쪽 뒷사각)까지 이동해 안정적으로 공을 넘기는 연습이에요. 파트너가 두 모서리를 번갈아 보내면, 돌아 나가 클리어나 드롭으로 넘기고 다시 가운데로 돌아옵니다.',
          point: '발이 먼저 도착하고 라켓이 따라가야 해요. 뒤로 갈 때 상체를 젖히지 말고 옆으로 돌아 들어가는 게 핵심입니다.'
        }
      ]
    },
    weight: {
      title: '오후 · 보강 웨이트',
      total: '약 50분',
      order: '코어 · 허리 → 하체 → 상체 · 팔',
      groups: [
        {
          name: '코어 · 허리 (몸통을 잡아 주는 힘)',
          items: [
            { name: '중량 크런치', load: '10kg', sets: '30개 × 5세트',
              how: '배에 10kg 원판(또는 덤벨)을 얹고 윗몸을 올려요. 목으로 당기지 말고 배에 힘을 주고 천천히 올라갑니다.' },
            { name: '백 익스텐션 3방향', load: '', sets: '1번에 10개',
              how: '엎드려서 허리·등을 들어 올리기(가운데·왼쪽·오른쪽 3방향을 1개로 묶어 10개). 스매시·하이클리어 뒤 허리를 받쳐 줍니다.' }
          ]
        },
        {
          name: '하체 (코트를 뛰는 다리)',
          items: [
            { name: '스쿼트', load: '선수 기준 80kg', sets: '10개 × 3세트',
              how: '무릎과 발끝 방향을 맞추고 앉았다 일어나요. 선수 기준은 80kg이지만 동호인·초보자는 맨몸이나 가벼운 무게부터 시작하세요.' },
            { name: '종아리 레이즈(카프 레이즈)', load: '', sets: '10개 × 3세트',
              how: '발끝으로 뒤꿈치를 들어 올렸다 천천히 내려요. 코트에서 앞뒤로 뛸 때 종아리가 버텨 줍니다.' }
          ]
        },
        {
          name: '상체 · 팔 (스매시를 버티는 힘)',
          items: [
            { name: '턱걸이', load: '', sets: '10개 × 3세트',
              how: '철봉에 매달려 가슴을 끌어올려요. 반동 없이 천천히. 힘들면 발을 살짝 대고 도와도 됩니다.' },
            { name: '덤벨컬', load: '10kg', sets: '10개씩',
              how: '팔꿈치를 몸에 붙이고 덤벨을 들어 올려요. 양팔 10개씩.' },
            { name: '어깨 보강', load: '', sets: '10개씩',
              how: '가벼운 덤벨로 옆으로 들어 올리기(사이드 레이즈) 10개씩. 스매시를 반복해도 어깨가 버티게 만듭니다.' },
            { name: '삼두 보강', load: '', sets: '10개씩',
              how: '팔꿈치를 고정하고 팔 뒤쪽 힘으로 펴기 10개씩. 스매시 마무리 힘을 만드는 동작이에요.' }
          ]
        }
      ],
      loadGuide: '선수 기준 중량은 스쿼트 80kg · 중량 크런치 10kg · 덤벨 10kg이에요. 동호인·초보자는 맨몸이나 가벼운 무게부터 내 몸에 맞춰 조절하세요. 5세트·3세트도 2~3세트로 줄여도 충분합니다.',
      stop: PAIN_RULE.stop + ' 무게를 줄여도 아프면 그 종목은 오늘 쉬고, 내일 아침 상태를 보고 다시 시작하세요.'
    }
  };

  /* 감각연습과 약점을 잇는 한 줄 — 고른 약점이 있으면 그 블록을 한 번 더 하도록 안내합니다. */
  function senseFocus(weakList) {
    var list = weakList || [];
    var has = function (s) { return list.indexOf(s) >= 0; };
    if (has('드라이브')) return { skill: '드라이브', text: '드라이브가 약점이라면 2대1 드라이브 10분을 한 번 더 도세요. ' + PRO_DRIVE.finger + ' ' + PRO_DRIVE.push + ' — 빠른 공 속에서도 라켓면이 흔들리지 않습니다. (' + PRO_DRIVE.source + ')' };
    if (has('드롭')) return { skill: '드롭', text: '드롭이 약점이라면 2대1 드롭 10분을 한 번 더. 네트 앞에 살짝 떨어뜨리는 감각은 반복 횟수가 만들어 줍니다.' };
    if (has('헤어핀')) return { skill: '헤어핀', text: '헤어핀이 약점이라면 몸풀기에서 헤어핀을 20개 더. 네트에 붙는 발과 손목을 함께 봐 주세요.' };
    if (has('풋워크')) return { skill: '풋워크', text: '풋워크가 약점이라면 뒷코트 감각연습을 5분 더. 뒤쪽 모서리까지 돌아 나오는 발이 먼저예요.' };
    if (has('스매시')) return { skill: '스매시', text: '스매시가 약점이라면 몸풀기 마지막 연결에서 타점(점프한 최고점에서 맞히기)을 한 번 더 확인하세요.' };
    return null;
  }

  /* senseRoutine(discipline, level, weakList)
   *   → 오전 코트 감각연습 3블록 + 오후 보강 웨이트 3묶음 (+ 급수별 조절 안내)
   * 같은 입력이면 같은 결과(순수 함수) — 카드가 다시 그려져도 흔들리지 않게 매번 새 객체로 돌려줍니다. */
  function senseRoutine(discipline, level, weakList) {
    var key = disciplineKey(discipline);
    function copyItem(it) {
      return { name: it.name, load: it.load, sets: it.sets, how: it.how };
    }
    var tier = GRADE_TIER[gradeOf(level)];
    var levelNote;
    if (tier != null && tier <= 1) {
      levelNote = '처음이면 2대1은 10분씩 20분으로 줄이고, 웨이트는 맨몸·2세트부터 해도 충분해요. 지금은 무게보다 감각을 익히는 게 먼저예요.';
    } else if (tier != null && tier >= 5) {
      levelNote = '선수부·자강은 위 볼륨 그대로 해도 됩니다. 대신 세트 사이 쉬는 시간을 지켜 자세가 깨지지 않게 하세요.';
    } else {
      levelNote = '동호인은 2대1을 10분씩 20~30분, 웨이트는 가벼운 무게로 2~3세트면 충분해요. 숫자보다 자세가 먼저입니다.';
    }
    var disciplineNote = key === '단식'
      ? '단식은 뒤쪽으로 밀리는 공이 많아 뒷코트 감각연습 10분을 빼지 마세요.'
      : key === '혼합복식'
        ? '혼합복식은 전위에서 끝내는 공이 많아 몸풀기 헤어핀과 2대1 드롭을 특히 신경 쓰세요.'
        : '복식은 짧고 빠른 랠리가 많아 2대1 숏드라이브·드라이브 10분이 특히 중요해요.';
    return {
      title: SENSE.title,
      note: SENSE.note,
      discipline: key,
      disciplineNote: disciplineNote,
      levelNote: levelNote,
      court: {
        title: SENSE.court.title, total: SENSE.court.total, order: SENSE.court.order,
        blocks: SENSE.court.blocks.map(function (b) {
          var out = {
            name: b.name, min: b.min, how: b.how, point: b.point,
            parts: (b.parts || []).map(function (p) { return { name: p.name, how: p.how }; })
          };
          if (b.sides) out.sides = b.sides;
          return out;
        })
      },
      weight: {
        title: SENSE.weight.title, total: SENSE.weight.total, order: SENSE.weight.order,
        groups: SENSE.weight.groups.map(function (g) {
          return { name: g.name, items: g.items.map(copyItem) };
        }),
        loadGuide: SENSE.weight.loadGuide,
        stop: SENSE.weight.stop
      },
      focus: senseFocus(weakList),
      summary: '감각연습 3블록(45~50분) · 보강 웨이트 3묶음',
      source: SENSE.source
    };
  }

  /* ---------- 시합 당일 준비 (bm-v1.70.0) ----------
   * 체전 1등 선수 현장 기준(2026-11-24 인터뷰)에서 두 가지를 그대로 옮겼습니다.
   *   ① 시합 들어가기 직전 — 가볍게 조깅 → 스트레칭으로 관절 풀기 → 코트에서 시합
   *      (사용자 답변: "조깅하고 스트레칭하고 시합 뛰고")
   *   ② 복식 수비 → 공격 전환 — 공을 세게 한 번 쳐서 상대를 뒤로 밀리게 만든 다음,
   *      코스를 틀거나 짧게 놓아 빈틈을 노리기 (사용자 답변: "공을 세게한번쳐서 밀리게 하고 틀거나 놔")
   * 평소 훈련 웜업(WARMUP · PREVENT)과 네트 예열 구조는 그대로 두고,
   * 대회·시합이 있는 날에만 이 순서를 하나 더 얹습니다. */
  var MATCH_DAY = {
    title: '시합 당일 준비',
    note: '대회나 시합이 있는 날, 코트에 들어가기 전 순서예요. 평소 하던 웜업은 그대로 하고, 그 위에 이 세 가지를 순서대로 더하면 됩니다.',
    steps: [
      {
        name: '가볍게 조깅', min: 5,
        how: '코트 밖에서 몸이 따뜻해질 때까지 가볍게 뜁니다. 옆 사람과 이야기할 수 있는 속도면 충분하고, 숨이 조금 차면 멈춰도 돼요.'
      },
      {
        name: '스트레칭으로 관절 풀기', min: 5,
        how: '발목·무릎·어깨를 크게 돌리고 다리를 앞뒤로 흔들어 관절을 풀어 줍니다. 시합 직전에는 힘을 오래 주는 스트레칭보다 움직이면서 푸는 스트레칭이 몸을 덜 굳게 해요.'
      },
      {
        name: '코트에서 시합', min: 0,
        how: '이제 코트에 들어가 실제 경기처럼 뛰어 봅니다. 첫 랠리는 힘을 조금 빼고 시작해 셔틀 속도와 코트 감각을 확인한 뒤 올리세요.'
      }
    ],
    order: '가볍게 조깅 → 스트레칭으로 관절 풀기 → 코트에서 시합',
    switchTitle: '수비에서 공격으로 뒤집기',
    switchNote: '복식에서 수비에 몰려 있을 때 공격으로 뒤집는 순서예요. 한 번에 바꾸려 하지 말고, 밀어낸 다음에 바꿉니다.',
    switchSteps: [
      {
        name: '① 세게 한 번 쳐서 밀어내기',
        how: '수비에서 받은 공을 아래로 힘 있게 한 번 쳐서(드라이브·푸시) 상대 쪽 깊숙이 보냅니다. 상대 두 명이 뒤로 물러나야 다음이 열려요.'
      },
      {
        name: '② 밀린 걸 보고 코스 틀기 · 짧게 놓기',
        how: '상대가 뒤로 물러난 순간 앞이 비어요. 그때 대각이나 직선으로 코스를 틀거나, 네트 앞에 살짝 짧게 놓아 빈 곳을 찌릅니다.'
      },
      {
        name: '③ 순서 지키기',
        how: '밀기 전에 방향부터 바꾸면 앞을 지키는 상대에게 그대로 걸립니다. 세게 한 번 → 상대가 물러나는지 보기 → 코스 바꾸기, 이 순서를 지키세요.'
      }
    ],
    partner: '파트너와 미리 약속해 두세요. 한 명이 세게 밀어 상대를 뒤로 보내면, 다른 한 명은 네트 쪽으로 붙어 앞자리를 차지합니다(전후 전환).',
    defenseTitle: '수비에서 받는 타이밍',
    defenseNote: '예측한 수비와 예측 못 한 수비는 받는 자리가 달라야 해요.',
    defenseSteps: [
      {
        name: '예측한 공 — 앞에서 짧게',
        how: '상대가 어디로 칠지 예측했으면 앞에서 짧게 잡아 바로 압박합니다. 이때는 앞에서 치는 게 오히려 상대를 몰아붙여요.'
      },
      {
        name: '예측 못 한 공 — 뒤로 살짝 당겨 여유',
        how: '예측하지 못한 공을 앞에서 급하게 치려 하면 공이 더 빠르게 느껴져 실수가 나요. 몸 쪽 뒤로 살짝 당겨 시간을 벌고, 최대한 편한 자세로 여유 있게 받아치세요.'
      }
    ],
    /* ---------- 강한 스매시 수비 (bm-v1.103.0) ----------
     * 체전 1등 선수 현장 기준(2026-11-28 인터뷰 제보):
     *   "상대 스매시가 엄청 강할 때는 서서 맞서지 말고 자세를 낮게 숙여서 수비 시야·타점을 확보하고,
     *    공을 뒤로 끌어서(임팩트에 여유를 두고 흡수하듯) 받아 넘긴다."
     * 세게 오는 공을 '맞받아 치는' 대신 '받아 담아 넘기는' 순서를 3단계로 나눕니다.
     * 실명은 쓰지 않고 '체전 1등 선수 현장 기준'으로만 부릅니다. */
    heavyTitle: '강한 스매시는 낮게 · 뒤로 끌어 받기',
    heavyNote: '상대 스매시가 세게 내려오는 날은 서서 맞서면 라켓이 밀려 공이 위로 뜹니다. 자세를 낮추고, 공을 받아 담는다는 느낌으로 넘기세요.',
    heavySteps: [
      {
        name: '① 서서 맞서지 말고 자세부터 낮추기',
        how: '상대가 내려칠 준비가 보이면 몸을 세운 채 버티지 말고 무릎을 굽혀 앉듯이 자세를 낮춥니다. 라켓은 허리 아래로 내리고 눈은 상대 라켓 면을 봅니다. 낮게 앉으면 공이 보이는 시야와 맞는 타점이 함께 확보됩니다.'
      },
      {
        name: '② 공을 뒤로 끌어 흡수하기',
        how: '라켓을 공에 대고 힘으로 맞받아치면 셔틀 속도에 밀려 공이 위로 뜹니다. 공이 라켓에 닿는 순간 라켓을 살짝 뒤로 빼며 손목 힘을 빼면 빠른 공이 라켓 위에서 한 박자 죽습니다. 임팩트에 여유를 두고 받아 담듯이 흡수하는 느낌으로 받으세요.'
      },
      {
        name: '③ 높게 · 길게 넘겨 자세 다시 세우기',
        how: '흡수한 공은 네트 위로 넉넉히 띄워 상대 뒤 코너로 보냅니다. 넘기는 사이 숨을 한 번 내쉬고 자세를 다시 세우면 다음 공격도 같은 방법으로 받을 수 있습니다.'
      }
    ],
    heavyDrill: '짝과 2대1로 강한 스매시만 계속 받아 보세요. 10개마다 자세가 낮았는지, 라켓이 뒤로 빠져 공을 흡수했는지 확인합니다.',
    heavySource: '체전 1등 선수 현장 기준(2026-11-28) — 강한 스매시는 낮게, 뒤로 끌어 흡수',
    /* ---------- 체력 저하 시 템포 정리 (bm-v1.103.0) ----------
     * 같은 인터뷰 제보:
     *   "경기 중 체력이 급격히 떨어지거나 숨이 찰 때는 무리해서 바로 다음 랠리로 들어가지 말고,
     *    신발끈을 다시 묶거나 물을 한 모금 마시는 등 규정 안에서 자연스러운 루틴으로 시간을 벌며
     *    호흡과 템포를 정리한다."
     * 규정을 피해 가는 요령이 아니라, 경기 흐름 안의 자연스러운 동작으로 숨을 돌리는 순서입니다. */
    tempoTitle: '체력 떨어질 때 — 템포 정리',
    tempoNote: '경기 중 숨이 차고 다리가 무거워지는 순간이 옵니다. 그때 바로 다음 랠리로 뛰어들면 실수가 이어지니, 규정 안에서 자연스럽게 시간을 벌어 호흡과 템포를 다시 잡으세요.',
    tempoSteps: [
      {
        name: '① 점과 점 사이에 내 시간 만들기',
        how: '신발끈을 다시 묶거나 물을 한 모금 마시고, 셔틀 깃을 정리하거나 그립을 한 번 쥐어 봅니다. 심판이 봐도 경기 흐름 안의 자연스러운 동작이면 그 사이 숨이 돌아옵니다.'
      },
      {
        name: '② 숨부터 정리하기',
        how: '코로 길게 들이쉬고 입으로 길게 내쉬기를 두세 번 하면서 어깨 힘을 풉니다. 숨이 찬 채로 다음 랠리에 들어가면 발놀림부터 무너집니다.'
      },
      {
        name: '③ 다음 랠리는 낮은 템포로 시작하기',
        how: '첫 2~3구는 세게 노리지 말고 깊게 길게 보내 랠리를 길게 가져갑니다. 그 안에서 숨이 돌아오면 그때 코스 하나만 정해 마무리하세요.'
      }
    ],
    tempoSource: '체전 1등 선수 현장 기준(2026-11-28) — 체력이 떨어질 때 신발끈·물 한 모금으로 템포 정리',
    singleNote: '단식도 같아요. 세게 깊게 한 번 보내 상대를 뒤로 밀어낸 뒤, 드롭이나 코스 변경으로 앞뒤를 흔들어 빈 곳을 노리세요.',
    source: '체전 1등 선수 현장 기준(2026-11-24·11-28) — 시합 직전 조깅·스트레칭 후 시합 / 수비에서 세게 밀고 코스 틀기 / 강한 스매시는 낮게·뒤로 끌어 / 체력 떨어질 때 템포 정리'
  };

  /* matchDay(discipline)
   *   → 시합 직전 3단계 + 종목에 맞춘 수비→공격 전환 (복식·혼합복식은 3단계, 단식은 한 줄 안내)
   * 같은 입력이면 같은 결과(순수 함수) — 카드가 다시 그려져도 흔들리지 않게 매번 새 객체로 돌려줍니다. */
  function matchDay(discipline) {
    var key = disciplineKey(discipline);
    var dbl = key !== '단식';
    return {
      title: MATCH_DAY.title,
      note: MATCH_DAY.note,
      discipline: key,
      order: MATCH_DAY.order,
      steps: MATCH_DAY.steps.map(function (s) {
        return { name: s.name, min: s.min, how: s.how };
      }),
      switchBlock: {
        title: MATCH_DAY.switchTitle,
        note: dbl ? MATCH_DAY.switchNote : MATCH_DAY.singleNote,
        steps: dbl ? MATCH_DAY.switchSteps.map(function (s) { return { name: s.name, how: s.how }; }) : [],
        partner: dbl ? MATCH_DAY.partner : ''
      },
      defenseBlock: {
        title: MATCH_DAY.defenseTitle,
        note: MATCH_DAY.defenseNote,
        steps: MATCH_DAY.defenseSteps.map(function (s) { return { name: s.name, how: s.how }; })
      },
      /* 강한 스매시 수비 — 자세 낮추기 · 뒤로 끌어 흡수 · 높게 넘겨 재정비 (bm-v1.103.0) */
      heavyBlock: {
        title: MATCH_DAY.heavyTitle,
        note: MATCH_DAY.heavyNote,
        steps: MATCH_DAY.heavySteps.map(function (s) { return { name: s.name, how: s.how }; }),
        drill: MATCH_DAY.heavyDrill,
        source: MATCH_DAY.heavySource
      },
      /* 체력이 떨어질 때의 템포 정리 — 점 사이 시간 벌기 · 숨 정리 · 낮은 템포로 시작 (bm-v1.103.0) */
      tempoBlock: {
        title: MATCH_DAY.tempoTitle,
        note: MATCH_DAY.tempoNote,
        steps: MATCH_DAY.tempoSteps.map(function (s) { return { name: s.name, how: s.how }; }),
        source: MATCH_DAY.tempoSource
      },
      summary: '시합 직전 3단계 · 수비에서 공격 전환 · 수비 타이밍 · 강한 스매시 · 템포 정리',
      source: MATCH_DAY.source
    };
  }

  /* paceGuide(cond, load, painList, streakDays, intensity)
   *   level: brake(오늘은 낮춰라) / caution(자세 깨지면 멈춰라) / keep(계획대로)
   * 기준: 컨디션 ≤ 2 · 주간 부하 급증(1.5배 이상) · 지난주보다 25% 이상 증가 ·
   *       통증 + 고강도(8 이상) · 5일 연속 훈련 + 고강도 */
  function paceGuide(cond, load, painList, streakDays, intensity) {
    var c = cond == null ? null : Number(cond);
    var i = intensity == null ? null : Number(intensity);
    var pains = (painList || []).filter(Boolean);
    var zone = (load && load.zone) || '';
    var ratio = (load && load.ratio) || 0;
    var change = (load && load.change) || 0;
    var streak = streakDays || 0;
    var reasons = [];

    if (c != null && c <= 2) reasons.push('컨디션 ' + c);
    else if (c != null && c <= 4) reasons.push('컨디션 ' + c + ' (회복 쪽)');
    if (zone === 'spike') reasons.push('주간 부하 ' + ratio + '배 급증');
    else if (zone === 'watch') reasons.push('주간 부하 ' + ratio + '배 (조금 높음)');
    if (zone && change >= 25) reasons.push('지난주보다 ' + change + '% 증가');
    if (pains.length) reasons.push('통증 ' + pains.slice(0, 2).join('·'));
    if (streak >= 5) reasons.push(streak + '일 연속 훈련');

    var brake = (c != null && c <= 2) || zone === 'spike' || (zone && change >= 25) ||
      (pains.length && i != null && i >= 8) || (streak >= 5 && i != null && i >= 8);
    var caution = !brake && ((c != null && c <= 4) || zone === 'watch' || pains.length ||
      streak >= 4 || (i != null && i >= 9));
    var level = brake ? 'brake' : caution ? 'caution' : 'keep';
    var text = level === 'brake' ? SELF_PACE.brake : level === 'caution' ? SELF_PACE.caution : SELF_PACE.keep;
    /* 통증이 있으면 강도 조절 문구보다 '바로 멈추는 기준'을 먼저 둡니다 */
    if (pains.length) text = PAIN_RULE.stop + ' ' + text;

    return {
      level: level,
      label: SELF_PACE.label,
      text: text,
      rule: SELF_PACE.rule,
      painStop: pains.length ? PAIN_RULE.stop : '',
      reasons: reasons
    };
  }

  /* ---------- 부상별 기준 · 처방 ----------
   * signs: 병원에 가야 하는 신호 / rehab: 집에서 할 수 있는 관리 / stretch / ret: 복귀 수칙
   * 근거: [EHS24] 어깨, [YOUNG05]·[SILVA23] 무릎, [VRI16] 발목, [HEALTHY21]·[TRAV19] 아킬레스 */
  var INJURY = {
    '목': {
      signs: ['팔로 저리는 느낌이 내려가면 즉시 진료', '2주 이상 목 통증이 이어지면 진료'],
      rehab: ['목 주변 근육 긴장 시 20분 온찜질 후 가벼운 움직임', '스마트폰·장시간 고개 숙임 자세 줄이기'],
      stretch: ['턱 당기기 10회 × 2세트', '어깨 돌리기 10회씩 앞·뒤', '고개 천천히 좌우로 10초씩'],
      ret: ['스매시·클리어 개수를 절반으로 줄이고 3일간 경과 확인']
    },
    '어깨': {
      signs: ['팔을 60~120° 들어올릴 때 통증이 심하거나 밤에 아파서 깨면 충돌 의심', '팔을 들어 올리기 힘들어지면 진료'],
      rehab: [
        '머리 위로 치는 스매시·클리어 횟수를 오늘 하루 절반으로 줄이기',
        '밴드나 가벼운 아령으로 3초 천천히 버티며 바깥으로 돌리는 어깨 브레이크 12회 × 3세트, 주 3회 (6주면 통증과 움직임이 좋아져요)',
        '통증 시 냉찜질 15분, 2주 이상 이어지면 정형외과 상담',
        '주로 치는 어깨가 반대쪽보다 안으로 덜 돌아가거나, 팔을 바닥 쪽으로 누를 때 손이 잘 안 내려가면 어깨 위험이 커요 — 옆으로 누워 어깨 뒤 풀기와 밴드로 뒤쪽 힘 기르기를 매일'
      ],
      stretch: ['가슴 문 열기 스트레칭 30초 × 2', '어깨 뒤쪽 풀기 30초 × 2', '어깨 원 그리기 10회씩'],
      ret: ['통증 3/10 이하에서 머리 위 샷 재개, 스매시 개수는 주당 20%씩만 늘리기']
    },
    '무릎': {
      signs: ['계단 내려가기·점프 착지에서 무릎 앞쪽 통증', '아침에 무릎이 뻣뻣하거나 붓기가 남으면 진료'],
      rehab: [
        '점프·계단·깊은 런지 횟수를 줄이고 무릎 주변 근육 먼저 강화',
        '하중은 20cm 스텝업 → 런지 → 한 발 내리기 순서로 단계 올리기',
        '붓기가 있으면 냉찜질 15분, 통증 지속 시 진료',
        '경기·훈련 후반(피로가 쌓일 때)에는 백핸드 쪽 런지 수를 줄이세요 — 포핸드보다 무릎에 비틀리는 힘이 더 실립니다'
      ],
      stretch: ['허벅지 앞 스트레칭 30초 × 2', '종아리 스트레칭 30초 × 2', '엉덩이(가위) 스트레칭 30초 × 2'],
      ret: ['통증 5/10까지는 허용, 다음 날 아침에 원래 통증으로 돌아와야 함', '2주 이상 같은 통증이면 진료']
    },
    '허리': {
      signs: ['다리로 저림이 내려오면 즉시 진료', '허리를 펼 때 통증이 심하면 진료'],
      rehab: ['셔틀 주울 때 무릎 굽혀 앉기, 허리 굽힌 자세 금지', '스매시 후 허리 펴기 동작 줄이기'],
      stretch: ['고양이-소 자세 10회', '햄스트링 스트레칭 30초 × 2', '누워서 무릎 잡기 30초 × 2'],
      ret: ['통증이 3일 이상 이어지면 강도를 낮추고 진료 (국가대표 조사에서 허리 상해가 가장 흔함)']
    },
    '팔꿈치': {
      signs: ['악력이 떨어지거나 물건 들 때 통증이면 진료', '2주 이상 이어지면 진료'],
      rehab: ['그립 압력을 낮추고 팔 힘 빼고 치기', '테니스 엘보 밴드 사용 고려', '백핸드 손목 스냅 동작 줄이기',
        '가벼운 물병을 들고 손목을 4~5초에 걸쳐 천천히 내리기 15회 × 3세트, 주 3번 — 4주 이상 하면 통증과 악력이 같이 좋아져요'],
      stretch: ['손목 굽히기 스트레칭 20초 × 3', '손목 펴기 15회 × 2 (가벼운 덤벨/물병)'],
      ret: ['통증 없는 범위에서 그립부터 바꾸고, 스매시는 통증 2/10 이하에서 재개']
    },
    '손목': {
      signs: ['새끼손가락 쪽 손목 통증 + 회전 시 통증이면 TFCC 손상 의심', '붓거나 힘이 안 들어가면 진료'],
      rehab: ['라켓 그립 두께 확인(너무 굵으면 손목 부담)', '손목 스냅 과사용 줄이기', '통증 시 테이핑 또는 보호대'],
      stretch: ['손목 원 그리기 10회', '손목 앞뒤 굽히기 20초 × 3'],
      ret: ['테이핑 후 네트 플레이부터 재개, 스매시는 마지막에']
    },
    '아킬레스건': {
      signs: ['아침 첫 발걸음에 통증/뻣뻣함', '건 부위를 눌렀을 때 아프거나 붓기가 있으면 진료'],
      rehab: [
        '점프·급정지 동작 줄이기, 운동 전 워밍업 10분은 필수',
        '종아리 천천히 내리기 운동 15회 × 3세트 하루 2회 (통증 5/10까지 허용)',
        '12주 정도 꾸준히 — 급하게 늘리면 재발합니다'
      ],
      stretch: ['벽 짚고 종아리 스트레칭 30초 × 3(무릎 펴고/굽히고)', '발목 돌리기 10회씩'],
      ret: ['통증 없는 범위에서 조깅 → 점프 순서로, 아침 통증이 없으면 강도 유지']
    },
    '발목': {
      signs: ['접질린 뒤 체중을 못 실으면 진료(골절 확인)', '반복해서 접질리면 진료'],
      rehab: ['한 발 서기 30초 × 3, 눈 감고 15초 × 2 (균형 훈련은 발목 접질림 위험을 40% 줄여요)', '접질린 뒤라면 보호대 착용 후 복귀',
        '대각선 뒤로 빠질 때 발끝이 아니라 발바닥 전체로 착지하세요 — 발목을 삐는 순간이 바로 여기서 나옵니다'],
      stretch: ['발목 앞뒤로 굽히기 20초 × 3', '발가락 벌리기 10회'],
      ret: ['균형 훈련을 주 3회 유지, 붓기 없이 뛸 수 있으면 경기 복귀']
    }
  };

  var GENERIC_CARE = {
    rehab: ['훈련 후 10분은 정리 운동으로 마무리하기', '통증이 3일 이상 이어지면 진료를 권장'],
    stretch: ['햄스트링 · 종아리 스트레칭 30초 × 2', '엉덩이 앞쪽 스트레칭 30초 × 2', '어깨 돌리기 10회씩']
  };

  function setsFor(drill, level) {
    var sets = drill.sets || {};
    var g = gradeOf(level);
    if (g && sets[g]) return sets[g];
    var raw = String(level == null ? '' : level).trim();
    if (raw && sets[raw]) return sets[raw];
    var tier = g ? GRADE_TIER[g] : -1;
    if (tier >= 0) {
      var legacy = TIER_LEGACY[tier];
      if (sets[legacy]) return sets[legacy];
    }
    return sets[LEVEL_FALLBACK] || sets['일반부'] || '3세트';
  }

  function takeDrills(skills, level, count) {
    var out = [], used = {};
    var pools = [];
    skills.forEach(function (s) { if (DRILLS[s]) pools.push(DRILLS[s]); });
    var maxLen = 0;
    pools.forEach(function (p) { maxLen = Math.max(maxLen, p.length); });
    for (var round = 0; round < maxLen && out.length < count; round++) {
      for (var i = 0; i < pools.length && out.length < count; i++) {
        var d = pools[i][round];
        if (!d || used[d.name]) continue;
        used[d.name] = 1;
        out.push({
          name: d.name, level: level || LEVEL_FALLBACK,
          method: d.method, sets: setsFor(d, level || LEVEL_FALLBACK), point: d.point
        });
      }
    }
    return out;
  }

  /* 최근 기록에서 자주 나온 약점·통증 세기 */
  function tally(records, key) {
    var counts = {};
    records.forEach(function (r) {
      (r[key] || []).forEach(function (v) { counts[v] = (counts[v] || 0) + 1; });
    });
    return Object.keys(counts)
      .map(function (k) { return { name: k, n: counts[k] }; })
      .sort(function (a, b) { return b.n - a.n || (a.name < b.name ? -1 : 1); });
  }

  function recentWindow(records, days) {
    var today = U.parseYmd(U.ymd());
    return records.filter(function (r) {
      var d = U.parseYmd(r.date);
      if (!d) return false;
      var diff = (today - d) / 86400000;
      return diff >= 0 && diff <= (days || 14);
    });
  }

  function winStats(list) {
    var w = 0, l = 0;
    list.forEach(function (r) {
      var res = r.result || BM.domain.resultFromScore(r.score);
      if (res === '승') w++;
      else if (res === '패') l++;
    });
    return { wins: w, losses: l, total: w + l, rate: w + l ? Math.round((w / (w + l)) * 100) : null };
  }

  /* ---------- 여러 경기(21·25점제) 점수 흐름 ----------
   * 일지에 남긴 "최종 점수"만으로 읽을 수 있는 것만 말합니다.
   * 경기 중간 흐름(역전·연속 실점)은 기록이 없으므로 추측하지 않고 '가능성'으로만 씁니다.
   * [NA24] 국제대회 남자복식 233세트 — 후반 득점이 승패를 가른 주요 변인.
   * [BARR16] 세계선수권 남자단식 136게임 — 0~7점·8~14점·15~21점 세 구간으로 나눠 보면
   *         1구간에서 한 번도 앞서지 못한 선수의 78%가 그 게임을 졌고, 2·3구간 1점차는 이기기에 부족했으며,
   *         승자는 중반~후반에 5점 이상 차를 냈습니다. → '중반(8~14점)까지 3점 이상'을 코트 목표로 안내.
   * [PHOM15] 랠리 약 7초·휴식 약 15초(1:2) — 경기 사이 회복을 규칙적으로.
   * [PHOM20] 부상은 훈련 후반(48%)에 많고 피로로 힘·고유수용감각이 떨어질 때 늘어남. */
  var GAME_PHASE = {
    phases: [[0, 7], [8, 14], [15, 21]],   /* [BARR16] 21점제 구간 */
    noLeadFirstLossPct: 78,                /* [BARR16] 1구간 한 번도 리드 없음 → 패배 */
    winnerMidMargin: 5,                    /* [BARR16] 승자의 중반~후반 최대 점수차 */
    targetLead: 3,                         /* 코트 목표: 중반까지 3점 이상 앞서기 */
    closeMargin: 3,                        /* 접전 기준(3점차 이내) */
    source: 'Barreira, Chiminazzo & Fernandes, Int J Perform Anal Sport 16(2):687-694, 2016 (DOI 10.1080/24748668.2016.11868916)'
  };

  function gameMode(games, explicit) {
    var m = Number(explicit);
    if (m === 11 || m === 15 || m === 21 || m === 25) return m;
    var seen = 0;
    (games || []).forEach(function (g) {
      var mm = Number(g && g.mode);
      if (!seen && (mm === 11 || mm === 15 || mm === 21 || mm === 25)) seen = mm;
    });
    return seen || 21;
  }

  /* 일지에서 고른 점수제(21·25) — 고른 값이 먼저, 없으면 가장 최근에 남긴 점수제를 잇습니다.
   * (예전에는 '이번 주 루틴'이 21점제로 고정돼 25점제로 치는 선수에게도 21점제를 권했습니다.) */
  function scoreModeOf(draft, records) {
    var m = Number(draft && draft.gameMode);
    if (m === 21 || m === 25) return m;
    var list = U.sortBy((records || []).filter(function (r) {
      return r && r.games && r.games.length;
    }), function (r) { return (r.date || '') + (r.createdAt || ''); }, true);
    if (list.length) {
      var g = list[0].games[0];
      var mm = Number(g && g.mode);
      if (mm === 21 || mm === 25) return mm;
    }
    return 21;
  }

  function gameFlow(games, explicitMode, discipline) {
    var list = [];
    (games || []).forEach(function (g) {
      if (!g) return;
      var a = Number(g.a), b = Number(g.b);
      if (!isFinite(a) || !isFinite(b)) return;
      list.push({ a: a, b: b });
    });
    var flow = {
      mode: gameMode(games, explicitMode), count: 0, wins: 0, losses: 0,
      avgMargin: 0, close: 0, deuce: 0, blowout: 0,
      firstMargin: 0, lastMargin: 0, fade: false, tips: [],
      /* 접전(3점차 이내) 성적 — 점수만으로 셀 수 있는 유일한 '마무리' 지표 */
      clutch: { games: 0, wins: 0, losses: 0 }
    };
    if (!list.length) return flow;

    var mode = flow.mode;
    var margins = [], total = 0, close = 0, deuce = 0, blowout = 0;
    var closeWins = 0, closeLosses = 0;
    list.forEach(function (g) {
      var m = g.a - g.b;
      margins.push(m);
      total += Math.abs(m);
      if (Math.abs(m) <= 3) close++;
      if (Math.abs(m) <= 2 && Math.min(g.a, g.b) >= mode - 2) deuce++;
      if (Math.abs(m) >= 10) blowout++;
      var r = BM.domain.resultFromScore(g);
      if (r === '승') flow.wins++;
      else if (r === '패') flow.losses++;
      if (Math.abs(m) <= GAME_PHASE.closeMargin) {
        if (r === '승') closeWins++;
        else if (r === '패') closeLosses++;
      }
    });
    flow.count = list.length;
    flow.avgMargin = Math.round((total / list.length) * 10) / 10;
    flow.close = close;
    flow.deuce = deuce;
    flow.blowout = blowout;
    flow.clutch = { games: closeWins + closeLosses, wins: closeWins, losses: closeLosses };
    if (flow.clutch.games) flow.clutch.rate = Math.round((closeWins / flow.clutch.games) * 100);
    flow.firstMargin = margins[0];
    flow.lastMargin = margins[margins.length - 1];
    /* 여러 경기를 치렀는데 마지막 경기에서 점수차가 5점 이상 더 벌어졌으면
     * '후반 체력/집중력' 신호로 봅니다. (점수만 보는 참고 신호) */
    flow.fade = list.length >= 2 && flow.lastMargin < 0 && (flow.lastMargin - flow.firstMargin) <= -5;
    flow.tips = flowTips(flow, discipline);
    return flow;
  }

  function signed(n) { return (n > 0 ? '+' : '') + n; }

  /* 점수 흐름에 대한 실전 문구 — 코치가 일지에 적어 주는 말투로 짧게 */
  function flowTips(flow, discipline) {
    var out = [];
    if (!flow || !flow.count) return out;
    var d = String(discipline || '').trim();
    var singles = d.indexOf('단식') >= 0;

    if (flow.mode === 25) {
      out.push('25점제는 21점제보다 4점 더 길어요. 중반(12~13점)에서 한 번 숨을 고르며 남은 전술을 정하고, 마지막 5점은 안전한 선택부터 하세요.');
    }
    if (flow.fade) {
      out.push('첫 경기 ' + signed(flow.firstMargin) + '점차 → 마지막 경기 ' + signed(flow.lastMargin) +
        '점차로 벌어졌어요. 여러 경기를 뛰는 날은 경기 사이 60~90초를 규칙적으로 쉬세요 — 물 조금, 앉기, 다리 올리기, 긴 날숨 6회.');
    }
    if (flow.deuce >= 1) {
      out.push('마지막 2~3점까지 간 경기가 ' + flow.deuce + '경기예요' +
        (flow.clutch && flow.clutch.games ? ' (3점차 이내 ' + flow.clutch.games + '경기 중 ' + flow.clutch.wins + '승 ' + flow.clutch.losses + '패)' : '') + '. ' +
        flow.mode + '점제는 막판 실수 하나가 세트를 바꿉니다. 마지막 3~4점에서는 새 기술을 꺼내지 말고, 서브는 숏서브로 고정하고 리시브는 네트 앞으로 붙이세요. ' +
        '그 전에 ' + GAME_PHASE.phases[1][0] + '~' + GAME_PHASE.phases[1][1] + '점 구간에서 ' + GAME_PHASE.targetLead + '점 이상 앞서 두면 마지막에 뒤집히지 않아요.');
    } else if (flow.close >= 2) {
      out.push('3점차 이내 접전이 ' + flow.close + '경기예요' +
        (flow.clutch && flow.clutch.games ? ' (' + flow.clutch.wins + '승 ' + flow.clutch.losses + '패)' : '') +
        '. 이길 때도 이긴 이유가 분명해야 다음에 또 이깁니다. 접전에서 통한 샷 하나를 적어 두고, ' +
        GAME_PHASE.phases[1][0] + '~' + GAME_PHASE.phases[1][1] + '점 구간에서 ' + GAME_PHASE.targetLead + '점 이상 앞서 두는 걸 목표로 하세요.');
    } else if (flow.clutch && flow.clutch.games >= 2) {
      out.push('3점차 이내로 끝난 ' + flow.clutch.games + '경기에서 ' + flow.clutch.wins + '승 ' + flow.clutch.losses + '패였어요. ' +
        GAME_PHASE.phases[1][0] + '~' + GAME_PHASE.phases[1][1] + '점 구간에서 ' + GAME_PHASE.targetLead + '점 이상 앞서 두면 마지막에 뒤집히지 않아요. 첫 7점에서 한 번도 앞서지 못한 경기는 대부분 그대로 지니, 초반부터 한 점씩 가져가세요.');
    }
    var blowoutLoss = flow.blowout > 0 && flow.losses > 0;
    if (blowoutLoss) {
      out.push('10점 이상 벌어진 경기가 있었어요. 초반 5점은 깊은 클리어·드라이브로 안전하게 가고, 흐름이 안 좋으면 랠리를 길게 끌지 말고 짧게 끝내는 쪽을 택하세요.');
    }
    if (!singles) {
      out.push('다음 경기에서는 서브 실점과 리시브 실점만 따로 세어 보세요. 국제대회 남자복식 분석에서도 이 두 가지가 승패를 가른 변인이었어요.');
    } else {
      out.push('11점 전·후로 실점을 나눠 적어 보세요. 후반에 실점이 몰리면 풋워크 피로를 먼저 의심하고, 경기 사이 회복 시간을 늘리세요.');
    }
    return out.slice(0, 3);
  }

  /* ---------- 주간 부하(내부 부하 = 운동 분 × 주관적 강도) ----------
   * 세션 RPE 방식(Foster 2001)으로 기록된 시간·강도를 그대로 곱해 씁니다.
   * [GABB16] 급성(최근 1주):만성(직전 4주 주당 평균) 0.8~1.3 = 참고 구간, 1.5 이상 = 급증.
   * [BMJ25] 부상의 40%가 직전 주 훈련부하 10% 이상 급증과 연관.
   * 진단이 아니라 '늘리는 속도'를 보는 참고 지표입니다. */
  function sessionLoad(r) {
    var m = Number(r && r.minutes);
    var i = Number(r && r.intensity);
    if (!isFinite(m) || m <= 0) return 0;
    if (!isFinite(i) || i <= 0) return m;
    return m * i;
  }

  function loadIndex(records, draft) {
    var out = { acute: 0, chronic: 0, ratio: 0, change: 0, sessions: 0, zone: '', tips: [] };
    var today = U.parseYmd(U.ymd());
    if (!today) return out;
    var acute = 0, prior = 0, past = 0, pastSessions = 0;
    var pastWeeks = {};
    /* 2026-12-18 18:00 점검 — 최근 7일 기록·오늘 일지에 운동 시간(분)이 비어 있으면
     *   계산할 시간이 없는데도 '0배 · 적음'으로 보였습니다. 그런 날은 zone='missing'으로 구분합니다. */
    var recentLogged = 0, recentTimed = 0;

    (records || []).forEach(function (r) {
      var d = U.parseYmd(r.date);
      if (!d) return;
      var diff = Math.round((today - d) / 86400000);
      if (diff < 0 || diff > 34) return;
      var load = sessionLoad(r);
      if (diff <= 6) {
        recentLogged++;
        if (load > 0) recentTimed++;
        acute += load;
      }
      else if (diff <= 13) { prior += load; pastSessions++; pastWeeks['w1'] = 1; }
      else { past += load; pastSessions++; pastWeeks['w' + Math.ceil(diff / 7)] = 1; }
    });
    /* 오늘 작성 중인 일지도 이번 주 부하에 넣습니다 */
    var todayLoad = sessionLoad(draft);
    var todayHasLog = !!(draft && (
      (draft.minutes != null && draft.minutes !== '') || (draft.intensity != null && draft.intensity !== '') ||
      (draft.cond != null && draft.cond !== '') || (draft.pain && draft.pain.length) ||
      (draft.weakness && draft.weakness.length) || (draft.done && draft.done.length) ||
      String(draft.note || '').trim() ||
      (draft.games || []).some(function (g) { return g && ((g.a !== '' && g.a != null) || (g.b !== '' && g.b != null)); })
    ));
    if (todayHasLog) { recentLogged++; if (todayLoad > 0) recentTimed++; }
    if (todayLoad) acute += todayLoad;
    out.acute = Math.round(acute);
    /* 4주 평균을 말하려면 최소 2주·3세션은 있어야 합니다 */
    if (!pastSessions || pastSessions < 3 || Object.keys(pastWeeks).length < 2) return out;

    out.sessions = pastSessions + (todayLoad ? 1 : 0);
    out.chronic = Math.round(past / 4);
    if (!out.chronic) return out;
    out.ratio = Math.round((acute / out.chronic) * 10) / 10;
    out.change = prior ? Math.round(((acute - prior) / prior) * 100) : 0;
    /* 2026-12-21 18:00 점검 — 최근 7일에 작은 기록(예: 5분)이 하나 있어도, 오늘 저장한 일지에
     *   운동 시간이 비어 있으면 오늘 기록이 빠진 채로 '0.1배 · 적음'(반올림하면 0배)으로 보였습니다.
     *   오늘 일지에 운동 시간을 적지 않은 날도 시간 미입력으로 구분해 부하를 단정하지 않습니다. */
    var todayUntimed = todayHasLog && !todayLoad;
    if (todayUntimed || (acute === 0 && recentLogged > 0 && recentTimed === 0)) {
      out.zone = 'missing';
      out.ratio = 0;
      out.change = 0;
      return out;
    }
    out.zone = out.ratio >= 1.5 ? 'spike' : out.ratio > 1.3 ? 'watch' : out.ratio < 0.8 ? 'low' : 'ok';
    out.tips = loadTips(out);
    return out;
  }

  function loadTips(load) {
    var out = [];
    if (load.zone === 'spike') {
      out.push('최근 7일 부하가 직전 4주 평균의 ' + load.ratio + '배로 급증했어요. 이번 주는 더 늘리지 말고, 다음 주에도 10% 넘게 올리지 마세요.');
    } else if (load.zone === 'watch') {
      out.push('최근 7일 부하가 직전 4주 평균의 ' + load.ratio + '배예요. 조금 높은 편이니 이번 주는 지금 볼륨을 유지하세요.');
    } else if (load.zone === 'low') {
      out.push('최근 7일 부하가 직전 4주 평균의 ' + load.ratio + '배로 적어요. 감각이 떨어지지 않게 다음 주는 10% 이내로만 올리세요.');
    } else if (load.zone === 'ok') {
      out.push('최근 7일 부하가 직전 4주 평균의 ' + load.ratio + '배예요. 지금 리듬이면 무리 없이 쌓이고 있어요.');
    }
    if (load.zone !== 'low' && load.change >= 15) {
      out.push('지난주보다 ' + load.change + '% 늘었어요. 주당 부하가 10% 넘게 뛰면 부상 위험이 커진다는 보고가 있으니 다음 주는 유지하세요.');
    }
    if (load.zone === 'spike' || (load.zone === 'watch' && load.change >= 25)) {
      out.push('잠이 부족하거나 통증이 생기면 그날은 세트 수를 20~30% 줄이고, 대신 풋워크·폼 점검으로 바꾸세요.');
    }
    return out.slice(0, 2);
  }

  /* ---------- 주간 부하 리듬 (단조로움 · 긴장) ----------
   * [FOST98][HADD17] 세션 RPE(분 × 주관적 강도) 부하를 하루 단위로 더해서
   *   단조로움 = 지난 7일 하루 부하 평균 ÷ 표준편차 (쉰 날은 0으로 셉니다)
   *   긴장    = 지난 7일 부하 합 × 단조로움
   * 매일 비슷하게 세게 치면 표준편차가 작아져 단조로움이 커지고, 그 상태에서 부하가 크면
   * 몸살·감기 같은 게 늘었다는 보고가 있습니다. 진단이 아니라 '쉬는 날을 넣었는지'를 보는 참고값입니다.
   * (단조로움 2.0 이상을 높은 편으로 보는 것이 이 논문들에서 쓰는 흔한 참고선입니다.) */
  var RHYTHM = {
    days: 7,
    minDays: 3,                 /* 7일 중 3일은 훈련해야 말합니다 */
    monotonyHigh: 2.0,          /* [FOST98][HADD17] 참고선 */
    monotonyVeryHigh: 3.0,
    flatMonotony: 9.9,          /* 하루 부하가 모두 같아 표준편차가 0일 때(계산 불가) */
    source: 'Foster, Med Sci Sports Exerc 30(7):1164-1168, 1998 (DOI 10.1097/00005768-199807000-00023) · ' +
      'Haddad et al., Front Neurosci 11:612, 2017 (DOI 10.3389/fnins.2017.00612)',
    sourceShort: '참고 논문 · Foster 1998 MSSE(단조로움·긴장) · Haddad 2017 Front Neurosci'
  };

  /* loadRhythm(records, draft) → { on, total, mean, sd, monotony, strain, restDays, level, label, text, tips }
   * 같은 입력이면 항상 같은 결과 (순수 함수) */
  function loadRhythm(records, draft) {
    var out = {
      on: false, days: RHYTHM.days, total: 0, mean: 0, sd: 0, monotony: 0, strain: 0,
      restDays: 0, trainDays: 0, level: '', label: '부하 리듬', text: '', tips: [],
      daily: [], source: RHYTHM.source, sourceShort: RHYTHM.sourceShort
    };
    var today = U.parseYmd(U.ymd());
    if (!today) return out;
    var daily = [], i;
    for (i = 0; i < RHYTHM.days; i++) daily.push({ date: U.ymd(U.addDays(today, -(RHYTHM.days - 1 - i))), load: 0 });
    var index = {};
    daily.forEach(function (d) { index[d.date] = d; });

    (records || []).forEach(function (r) {
      var d = index[r.date];
      if (!d) return;
      d.load += sessionLoad(r);
    });
    /* 오늘 작성 중인 일지도 오늘 부하로 넣습니다 */
    var todayD = index[U.ymd()];
    if (todayD) todayD.load += sessionLoad(draft);

    var total = 0, trainDays = 0, lightDays = 0;
    daily.forEach(function (d) {
      total += d.load;
      if (d.load > 0) trainDays++;
    });
    if (trainDays < RHYTHM.minDays || total <= 0) return out;

    var mean = total / RHYTHM.days;
    /* 가벼운 날 = 하루 평균 부하의 절반 이하로 줄인 날(세게 친 날과 번갈아 친 경우) */
    daily.forEach(function (d) { if (d.load > 0 && d.load <= mean * 0.5) lightDays++; });
    var variance = 0;
    daily.forEach(function (d) { variance += Math.pow(d.load - mean, 2); });
    var sd = Math.sqrt(variance / RHYTHM.days);
    var monotony = sd > 0 ? mean / sd : RHYTHM.flatMonotony;
    var strain = total * monotony;

    out.on = true;
    out.daily = daily;
    out.total = Math.round(total);
    out.mean = Math.round(mean);
    out.sd = Math.round(sd);
    out.monotony = Math.round(monotony * 10) / 10;
    /* 하루 부하가 모두 같아 표준편차가 0이면 긴장은 계산하지 않습니다(0으로 두고 문구로만 짚어 줍니다) */
    out.strain = sd > 0 ? Math.round(strain) : 0;
    out.trainDays = trainDays;
    out.lightDays = lightDays;
    out.restDays = RHYTHM.days - trainDays;
    out.level = out.monotony >= RHYTHM.monotonyVeryHigh ? 'flat' : out.monotony >= RHYTHM.monotonyHigh ? 'high' : 'ok';
    out.text = '지난 7일 부하 ' + out.total + ' · ' +
      (sd > 0 ? '단조로움 ' + out.monotony + ' (2.0 넘으면 높은 편)' : '매일 같은 부하(단조로움 최대)') +
      ' · 쉰 날 ' + out.restDays + '일';

    var tips = [];
    if (out.level !== 'ok' && out.restDays === 0) {
      tips.push('지난 7일 동안 하루도 안 쉬었어요. 부하가 매일 비슷하게 쌓이면 몸살·감기 같은 게 늘 수 있다는 보고가 있어요 — 이번 주 하루는 완전히 쉬거나 20분만 가볍게 하세요.');
    } else if (out.level !== 'ok') {
      tips.push('쉰 날은 있는데 운동한 날 강도가 거의 같아요(단조로움 ' + out.monotony + '). 세게 친 날 다음 날은 강도 5 이하로 낮춰 오르내림을 만들어 주세요.');
    } else if (out.lightDays >= 2) {
      tips.push('세게 친 날과 가볍게 한 날이 번갈아 있어요. 오르내림은 좋은 리듬이에요' +
        (out.restDays ? ' — 이대로 가세요.' : ' — 여기에 완전히 쉬는 날 하루만 더 넣으면 금상첨화예요.'));
    } else if (out.restDays >= 2) {
      tips.push('세게 친 날과 쉬는 날이 번갈아 있어요. 회복이 들어가는 좋은 리듬이에요 — 이대로 가세요.');
    } else if (out.restDays === 1) {
      tips.push('하루는 쉬었어요. 이 정도면 괜찮아요. 대회·시합이 가까운 주에는 하루 더 넣어 보세요.');
    } else {
      tips.push('지난 7일 중 완전히 쉰 날은 없었어요. 오르내림은 괜찮지만, 하루는 20분 이하로 확 줄이는 날을 넣어 두세요.');
    }
    if (out.level !== 'ok') {
      tips.push('이번 주는 총량을 20~30% 줄이거나 세트 수를 하나 빼서 부하를 낮춰 보세요.');
    }
    out.tips = tips.slice(0, 2);
    return out;
  }

  /* ---------- 선수 7대 훈련 밸런스 ----------
   * 선수 유형은 일지에 7항목(스트록·벽치기·코어·풋워크·스매시·상체·하체)을 적습니다(domain.js PRO_ITEMS).
   * 최근 2주 기록에서 무엇을 몇 번 했는지 세어 '아예 안 한 항목'만 1~2개로 짚어 줍니다.
   * [MA25] 훈련 종류마다 올려 주는 게 달라서(코어→스매시·민첩성, 하체→파워, 밸런스→균형, HIIT→VO2max)
   *        한 가지만 하면 구멍이 남습니다.
   * [WANG25] 하체가 점프력에 가장 크고 코어는 힘 전달, 상체는 스매시 속도(근거 적음), 8주 넘게 해야 효과적. */
  var PRO_BAL = {
    days: 14,                 /* 지난 2주 */
    minSessions: 3,           /* 7대 훈련을 3번은 적어야 말합니다 */
    skewShare: 0.6,           /* 한 항목이 절반 넘게 차지하면 '쏠림' */
    order: ['하체 근력운동', '코어', '상체 근력운동', '풋워크', '스트록', '벽치기', '스매시'],
    court: ['스트록', '벽치기', '풋워크', '스매시'],
    strength: ['하체 근력운동', '코어', '상체 근력운동'],
    items: {
      '하체 근력운동': {
        how: '스쿼트 · 런지 10회 × 3세트, 주 2회 (8주는 채워야 늘어요)',
        why: '점프 스매시 높이와 착지에서 버티는 힘은 하체 근력이 제일 크게 좌우해요.'
      },
      '코어': {
        how: '플랭크 40초 × 3 + 데드버그 10회 × 3, 주 2회',
        why: '코어가 받쳐 줘야 스매시 힘이 팔까지 그대로 넘어가요 — 8주 코어 훈련이 스매시 속도·정확도를 올렸어요.'
      },
      '상체 근력운동': {
        how: '풀업이나 밴드 당기기 8~12회 × 3세트, 주 2회',
        why: '어깨 뒤쪽 힘이 받쳐 줘야 스매시를 많이 쳐도 어깨가 안 찝혀요.'
      },
      '풋워크': {
        how: '6코너 스텝 30초 × 6, 주 2회',
        why: '발이 먼저 붙어야 스매시 준비가 돼요. 민첩성 훈련이 방향 전환을 앞당겨요.'
      },
      '스트록': {
        how: '클리어 · 드롭 50개씩, 주 2~3회',
        why: '코트에서 제일 많이 쓰는 기본기예요. 양이 줄면 경기에서 먼저 흔들려요.'
      },
      '벽치기': {
        how: '벽치기 10분 × 2세트, 주 2회',
        why: '짧은 시간에 손목·전완 리듬을 많이 가져갈 수 있어요.'
      },
      '스매시': {
        how: '점프 스매시 20~30개 × 3세트, 주 1~2회',
        why: '근력·코어가 받쳐 줄 때 스매시가 세지고 정확해져요 — 개수만 늘리면 어깨·팔꿈치가 먼저 지쳐요.'
      }
    },
    source: 'Ma et al., BMC Sports Sci Med Rehabil, 2025 (DOI 10.1186/s13102-025-01199-y) · ' +
      'Wang et al., Front Physiol, 2025 (DOI 10.3389/fphys.2025.1548869)',
    sourceShort: '참고 논문 · Ma 2025 BMC Sports Sci Med Rehabil · Wang 2025 Front Physiol'
  };

  /* proBalance(records, draft) → { on, sessions, counts, missing, add, level, text, pattern }
   * 같은 입력이면 항상 같은 결과 (순수 함수) */
  function proBalance(records, draft) {
    var out = {
      on: false, title: '7대 훈련 밸런스', windowDays: PRO_BAL.days, sessions: 0,
      counts: [], missing: [], add: [], level: '', label: '', text: '', pattern: '',
      source: PRO_BAL.source, sourceShort: PRO_BAL.sourceShort
    };
    var today = U.parseYmd(U.ymd());
    if (!today || !BM.domain || typeof BM.domain.proOf !== 'function') return out;

    var counts = {}, last = {}, sessions = 0;
    function eat(pro, date) {
      var keys = Object.keys(pro || {});
      if (!keys.length) return;
      sessions++;
      keys.forEach(function (k) {
        if (PRO_BAL.order.indexOf(k) < 0) return;
        counts[k] = (counts[k] || 0) + 1;
        if (!last[k] || String(date) > String(last[k])) last[k] = date;
      });
    }

    (records || []).forEach(function (r) {
      var d = U.parseYmd(r.date);
      if (!d) return;
      var diff = Math.round((today - d) / 86400000);
      if (diff < 0 || diff > PRO_BAL.days - 1) return;
      eat(BM.domain.proOf(r), r.date);
    });
    /* 오늘 작성 중인 일지(아직 저장 전)도 한 번으로 셉니다 */
    if (draft && draft.pro) {
      var pro = BM.domain.normalizePro ? BM.domain.normalizePro(draft.pro) : draft.pro;
      eat(pro, U.ymd());
    }
    if (sessions < PRO_BAL.minSessions) return out;

    out.on = true;
    out.sessions = sessions;
    out.counts = PRO_BAL.order.map(function (n) {
      return { name: n, n: counts[n] || 0, last: last[n] || '' };
    });
    out.missing = out.counts.filter(function (c) { return !c.n; }).map(function (c) { return c.name; });
    var done = out.counts.filter(function (c) { return c.n > 0; })
      .sort(function (a, b) { return b.n - a.n || (a.name < b.name ? -1 : 1); });
    var top = done[0] || null;
    var share = top ? top.n / sessions : 0;
    var strengthEmpty = PRO_BAL.strength.every(function (n) { return !counts[n]; });
    var courtDone = PRO_BAL.court.filter(function (n) { return counts[n]; });

    out.level = !out.missing.length ? 'ok' : strengthEmpty ? 'skew' : 'miss';
    out.label = !out.missing.length ? '7가지 다 했어요' : out.missing.length + '개 비었어요';
    out.text = '지난 2주 동안 7대 훈련을 ' + sessions + '번 적었어요.';
    if (out.level === 'skew') {
      out.pattern = '코트에서 하는 ' + courtDone.join('·') + '만 했고, 힘을 만들어 주는 ' +
        PRO_BAL.strength.join('·') + '은 한 번도 없어요.';
    } else if (out.level === 'miss') {
      out.pattern = (top ? '제일 많이 한 건 ' + top.name + '(' + top.n + '번)' : '고른 항목이 적었어요') +
        '. ' + out.missing.slice(0, 3).join('·') + (out.missing.length > 3 ? ' 외 ' + (out.missing.length - 3) + '개' : '') + '는 아직 없어요.' +
        (share >= PRO_BAL.skewShare ? ' 한쪽으로 쏠려 있어요.' : '');
    } else {
      out.pattern = '7가지가 다 들어갔어요. 이번 주도 이 순서대로 돌려 가면 돼요.';
    }

    if (out.missing.length) {
      var rest = PRO_BAL.order.filter(function (n) { return out.missing.indexOf(n) >= 0; });
      out.add = rest.slice(0, 2).map(function (n) {
        var it = PRO_BAL.items[n] || { how: '', why: '' };
        return { name: n, how: it.how, why: it.why };
      });
    }
    return out;
  }

  /* 급수 플랜 — 화면·시트 어디서든 같은 문구가 나오도록 */
  function gradePlan(level) {
    var g = gradeOf(level);
    if (!g) g = 'C조';
    var plan = GRADE_PLANS[g] || GRADE_PLANS['C조'];
    return { grade: g, focus: plan.focus, volume: plan.volume, rules: plan.rules.slice() };
  }

  /* 전술 노트 — 종목(복식/단식/혼합복식)에 맞는 3가지. 급수가 낮으면 기본 2개만.
   * 복식은 드라이브 싸움 한 줄을 더 붙입니다(4줄) — 체전 1등 선수 현장 기준의
   * '검지에 힘·짧은 스윙'이 전술 노트에서도 보이게 하기 위해서입니다 (bm-v1.94.0). */
  function playbook(discipline, level) {
    var d = String(discipline || '').trim();
    if (d.indexOf('혼합') >= 0) d = '혼합복식';
    else if (d.indexOf('단식') >= 0) d = '단식';
    else if (d.indexOf('복식') >= 0) d = '복식';
    else d = '복식';
    var all = TACTICS[d] || TACTICS['복식'];
    var tier = tierOf(level);
    var n = tier >= 0 && tier <= 1 ? 2 : 3;
    var g = gradeOf(level);
    var tips = all.slice(0, n);
    /* 복식 드라이브 싸움 — 급수가 올라간 사람에게만 한 줄 더 */
    if (d !== '단식' && tier > 1 && all.length > n) {
      var battle = null;
      for (var i = 0; i < all.length; i++) {
        if (all[i].indexOf('드라이브 싸움') >= 0) { battle = all[i]; break; }
      }
      if (battle && tips.indexOf(battle) < 0) tips.push(battle);
    }
    return { discipline: d, grade: g, tips: tips };
  }

  /* ---------- 핵심: 분석 ---------- */
  function analyze(input) {
    input = input || {};
    var draft = input.draft || {};
    var records = (input.records || []).slice();
    var level = input.level || draft.level || LEVEL_FALLBACK;
    var nick = draft.nick || input.nick || '회원';
    var discipline = input.discipline || draft.discipline || (input.me && input.me.discipline) || '';

    /* 오늘 일지(아직 저장 전)도 분석 대상에 포함 */
    var today = draft.date || U.ymd();
    /* 게임 점수: 여러 경기를 남겼으면 점수·승패를 합쳐서 봅니다.
     * (예전 한 경기 기록은 그대로 한 경기로 읽힙니다.) */
    var games = BM.domain.cleanGames(draft.games);
    var gsum = BM.domain.gamesSummary(games);
    /* 점수제: 일지에서 고른 21·25점제를 따릅니다(없으면 최근 기록의 점수제) */
    var scoreMode = scoreModeOf(draft, records);
    var flow = gameFlow(draft.games, draft.gameMode, discipline);
    var todayEntry = {
      date: today,
      cond: draft.cond, intensity: draft.intensity, minutes: draft.minutes,
      done: draft.done || [], score: gsum.first || draft.score || null,
      games: games, result: gsum.result || draft.result || '',
      pain: draft.pain || [], weakness: draft.weakness || [], userKey: draft.userKey
    };
    var history = records.filter(function (r) { return r.date !== today || r.cond !== draft.cond; });
    /* 부하 점검도 같은 일지(오늘·같은 컨디션)를 두 번 세지 않는 기록으로 계산합니다 */
    var load = loadIndex(history, draft);
    var window14 = recentWindow(history, 14);
    var window30 = recentWindow(history, 30);

    /* 약점: 최근 기록 + 오늘 선택 */
    var weakCounts = tally(window30, 'weakness');
    var painCounts = tally(window30, 'pain');
    var todayWeak = (draft.weakness || []).slice();
    /* 사용자가 실제로 고른 약점(기본값 대체 전) — 어깨 브레이크는 이 목록만 봅니다 */
    var realWeak = U.uniq(todayWeak.concat(weakCounts.map(function (w) { return w.name; })));
    var weakSkills = realWeak.slice(0, 3);
    if (!weakSkills.length) weakSkills = ['드라이브', '풋워크'];

    var painToday = draft.pain || [];
    var painTop = painCounts[0] || null;
    var repeatedPain = painCounts.filter(function (p) { return p.n >= 2; }).map(function (p) { return p.name; });
    /* 통증 묶음 — 오늘 통증 + 최근 30일 3회 이상. 어깨 브레이크와 맞춤처방·드릴이 함께 씁니다 */
    var painList = U.uniq(painToday.concat(painCounts.filter(function (p) { return p.n >= 3; }).map(function (p) { return p.name; })));
    /* 2026-12-19 18:00 점검 — 오늘 아픈 부위를 골랐으면 '저장된 처방'(회복·스트레칭)은 그 부위·오늘 이유 위주로만.
     * 예전에는 최근 30일 3회 이상 반복된 다른 부위(painList)의 처방까지 함께 저장돼, 발목만 고른 날에도
     * 허리·무릎·아킬레스건 처방이 섞였습니다. AI 진단·자세히 보기 카드의 '최근 일지' 안내는 그대로 두고
     * 처방 목록(care)에만, 오늘 이유 없이 지난 일지만으로 켜진 줄을 뺍니다. */
    var carePains = painToday.length ? U.uniq(painToday) : painList;
    function carePastOnly(guide) {
      if (!painToday.length) return false;
      if (guide && guide.level === 'past') return true;
      var why = (guide && guide.why) || [];
      return why.length > 0 && why.every(function (w) { return String(w).indexOf('최근 일지') === 0; });
    }
    /* 2026-12-24 06:00 점검 — 저장된 처방은 오늘 고른 약점(todayWeak) 말고 '지난 일지의 반복 약점'으로만
     * 켜진 가이드도 빼요. 오늘 '팔꿈치 + 헤어핀'만 골랐는데 최근 30일 기록의 '스매시' 약점이 realWeak에
     * 섞여 들어와, 회복에 '점프 최고점 스매시', 스트레칭에 '허리 보호' 루틴이 함께 저장됐어요.
     * AI 진단·자세히 보기 카드는 그대로 두고, 처방 목록(care)만 오늘 고른 부위·기술 기준으로 좁힙니다. */
    function careWeakPast(whyText) {
      var s = String(whyText || '');
      if (!s) return false;
      if (s === '주간 부하 급증') return true;                        /* 지난 기록으로 계산한 주간 부하 */
      var m = /^(.+?)\s*약점$/.exec(s);
      if (m) return todayWeak.indexOf(m[1]) < 0;                     /* '스매시 약점' */
      m = /^약점\s+(.+)$/.exec(s);
      if (m) return todayWeak.indexOf(m[1]) < 0;                     /* '약점 리시브' */
      return false;                                                  /* 오늘 이유·지난 통증 → 유지 */
    }
    function careTodayOff(guide) {
      if (!guide || !guide.on) return true;
      if (carePastOnly(guide)) return true;
      if (!todayWeak.length && !painToday.length) return false;       /* 오늘 선택이 없으면 예전 그대로 */
      if (guide.weakHit) return todayWeak.indexOf(guide.weakHit) < 0; /* why 없이 약점으로만 켜지는 가이드 */
      var why = (guide.why || []).map(String);
      if (why.length) return why.every(careWeakPast);                 /* 지난 약점만으로 켜진 줄만 뺍니다 */
      return guide.level === 'match';
    }
    /* 최근 일지에서 가져온 통증은 어느 날이었는지 함께 넘깁니다 (bm-v1.153.0)
     * — 오늘 고른 부위와 구분해 "최근 일지(12/5)에서 어깨 통증을 남겼어요"로 적기 위해서입니다. */
    var painLast = {};
    window30.forEach(function (r) {
      var d = String(r.date || '');
      (r.pain || []).forEach(function (p) {
        if (!p) return;
        if (!painLast[p] || d > painLast[p]) painLast[p] = d;
      });
    });
    /* 2026-12-11 18:00 점검 — 오늘 다리·발목 통증을 남긴 날은 '자세히 보기'의 하체 점프·스텝
     * 드릴(3단계 착지 교정 · 스플릿 스텝 · 리시브 첫발)을 쉬게 합니다.
     *  · 위 '추천 드릴'은 이미 상체·스트레칭·회복으로 바뀌어 있는데(PAIN_SAFE_DRILLS),
     *    아래 상세 카드에는 8개×2세트·10개×3세트 같은 하체 드릴이 그대로 펼쳐져 서로 부딪혔습니다.
     *  · 오늘 고른 통증만 봅니다(지난 일지의 통증은 '지난 통증' 단계로 두고 그대로 안내). */
    var legPauseToday = painToday.some(function (p) { return PAIN_LOWER_AREAS.indexOf(p) >= 0; });

    /* 승률 */
    var recentGames = U.sortBy(window30.filter(function (r) { return r.score; }), function (r) { return r.date; }, true).slice(0, 5);
    var ws = winStats(recentGames);
    var streakDays = 0;
    (function () {
      var dates = U.uniq(window30.map(function (r) { return r.date; })).sort().reverse();
      var todayD = U.parseYmd(U.ymd());
      if (!dates.length) return;
      var first = U.parseYmd(dates[0]);
      if (Math.round((todayD - first) / 86400000) > 1) return;
      streakDays = 1;
      for (var i = 1; i < dates.length; i++) {
        if (Math.round((U.parseYmd(dates[i - 1]) - U.parseYmd(dates[i])) / 86400000) === 1) streakDays++;
        else break;
      }
    })();

    var cond = draft.cond == null ? null : draft.cond;
    var intensity = draft.intensity == null ? null : draft.intensity;
    var minutes = draft.minutes == null ? null : draft.minutes;
    var done = draft.done || [];

    /* 자기 강도 조절 — 오늘 이 선수가 스스로 브레이크를 잡아야 하는 날인지 */
    var pace = paceGuide(cond, load, U.uniq(painToday.concat(repeatedPain)), streakDays, intensity);

    /* 최근 3일 안에 '센 훈련(강도 8 이상)'이 몇 번 있었는지 — 피로 누적 판단용 */
    var recentHard = 0;
    (function () {
      var todayD = U.parseYmd(U.ymd());
      history.forEach(function (r) {
        if (!r.date || r.intensity == null) return;
        var d = U.parseYmd(r.date);
        if (!d) return;
        var gapDays = Math.round((todayD - d) / 86400000);
        if (gapDays >= 1 && gapDays <= 3 && Number(r.intensity) >= 8) recentHard++;
      });
    })();

    /* 피로가 쌓였는데 점프·스매시를 고른 날 — 점프 높이↓·착지 충격↑ ([CHENG24]) */
    var jump = fatigueJump(cond, weakSkills, {
      intensity: intensity, load: load, recentHard: recentHard, pain: painToday
    });

    /* 수분·체온 · 정신 피로 (bm-v1.101.0)
     *   땀으로 빠지는 만큼(시간당 1L 안팎)과 머리부터 지친 날(반응 약 7% 느려짐)을 따로 봅니다.
     *   둘 다 '오늘 상태' 카드라서 분석 결과에 함께 담고, 화면은 한 접기('오늘 컨디션 케어')에 보여 줍니다. */
    var noteText = String(draft.note || '');
    /* 훈련계획 칸(선수 7대 훈련 pro · 문자열 plan)의 메모도 가이드 키워드로 읽습니다 (bm-v1.210.0) */
    var planText = '';
    (function () {
      var dpl = draft.plan;
      if (dpl && typeof dpl === 'object') {
        Object.keys(dpl).forEach(function (k) { planText += ' ' + k + ' ' + String(dpl[k] == null ? '' : dpl[k]); });
      } else if (dpl) planText += ' ' + String(dpl);
      if (draft.pro && typeof draft.pro === 'object') {
        Object.keys(draft.pro).forEach(function (k) { planText += ' ' + k + ' ' + String(draft.pro[k] == null ? '' : draft.pro[k]); });
      }
      if (draft.trainingPlan) planText += ' ' + String(draft.trainingPlan);
      if (draft.trainPlan) planText += ' ' + String(draft.trainPlan);
      planText = planText.trim();
    })();
    var hydration = hydrationGuide({
      minutes: minutes, intensity: intensity, games: gsum.count, note: noteText
    });
    /* 경기 사이 회복·보충 (bm-v1.151.0) — 하루 2경기 이상일 때만 켜집니다 */
    var between = betweenMatches({ games: gsum.count, minutes: minutes, intensity: intensity });
    var mental = mentalFatigue({
      cond: cond, intensity: intensity, rate: ws.rate, note: noteText, weak: todayWeak
    });
    /* 어깨 브레이크 (bm-v1.143.0) — 통증·메모·머리 위 샷·강도/시간으로 그날 어깨 부하를 봅니다.
     * 진단 한 줄·맞춤처방 한 줄·관절 보호 카드가 모두 이 결과를 함께 씁니다. */
    var shoulderBrake = shoulderBrakeGuide(painList, realWeak, {
      intensity: intensity, minutes: minutes, note: noteText, load: load, level: level,
      todayPains: painToday, painLast: painLast
    });
    /* 스매시 타점·점프 힘 (bm-v1.144.0) — 메모(스매시·타점·점프·네트에 걸림)나 약점(스매시·후위·타점)이
     * 있으면 켜지고, 하체 통증·센 날·긴 날이면 ② 다리 점프 힘을 먼저 보게 합니다. */
    var smashPoint = smashPointGuide(painList, realWeak, {
      intensity: intensity, minutes: minutes, note: noteText, level: level
    });
    /* 발목 재발 방지 (bm-v1.151.0) — 발목·발 통증이나 메모(접질·삐끗)가 있을 때만 켜집니다.
     * 진단 한 줄과 관절 보호 카드가 같은 결과를 함께 씁니다. */
    var ankle = ankleGuide(painList, { note: noteText, level: level, todayPains: painToday, painLast: painLast });
    /* 몸통 코어·허리 보호 (bm-v1.156.0) — 허리 통증·후위/스매시/클리어 약점·센 날/긴 날에 켜집니다. */
    var trunk = trunkGuide(painList, realWeak, {
      intensity: intensity, minutes: minutes, note: noteText, load: load, level: level,
      todayPains: painToday, painLast: painLast
    });
    /* 스플릿 스텝 첫발 (bm-v1.156.0) — 풋워크/수비/헤어핀/드롭 약점·무릎 통증·메모(스텝)에 켜집니다. */
    var pushOff = pushOffGuide(painList, realWeak, {
      note: noteText, level: level, todayPains: painToday, painLast: painLast
    });
    /* 점프 착지 발 각도·아킬레스건 보호 (bm-v1.171.0) — 점프/스매시 훈련·아킬레스건/발목/종아리 통증·
     * 스매시/풋워크 약점·점프/착지 메모·점프/스매시 고강도(강도 8+·90분+)에 켜집니다. */
    var landing = landingGuide(painList, realWeak, {
      intensity: intensity, minutes: minutes, done: done, note: noteText, level: level,
      todayPains: painToday, painLast: painLast
    });
    /* 리시브 첫발 0.18초 (bm-v1.162.0) — 서브·리시브·드라이브 약점이나 최근 경기 흐름이 좋지 않은 날.
     * 머리가 지친 날(mental)이면 방향 미리 읽기·호흡 루틴을 큐에 더합니다. */
    var serveReturn = serveReturnGuide(painList, realWeak, {
      games: gsum.count || ws.total, rate: ws.rate, cond: cond, mental: mental.on,
      note: noteText, level: level
    });
    /* 스플릿 스텝 타이밍 (bm-v1.180.0) — 풋워크·스텝·스플릿·발놀림·출발·반응·수비·리시브·런지·늦
     * 약점이나 메모에 켜지고, 최근 무릎·발목·아킬레스건·발바닥·종아리·정강이 통증이면 낮은 스플릿(guarded),
     * 오늘 풋워크를 센·긴 날은 타이밍 점검(load)으로 켜집니다. 반대발 밀기는 pushOff 카드가 맡습니다. */
    var splitStep = splitStepGuide(painList, realWeak, {
      note: noteText, level: level, todayPains: painToday, painLast: painLast, pause: legPauseToday,
      todayWeak: todayWeak, footDone: done.indexOf('풋워크') >= 0, intensity: intensity, minutes: minutes,
      withPushOff: pushOff.on && !pushOff.paused
    });
    /* 전위 런지 착지·무릎·발목 보호 (bm-v1.184.0) — 런지·전위·헤어핀·드롭 약점이나 메모(런지·앞으로 나가),
     * 최근 무릎·발목·아킬레스건·발바닥 통증, 고강도·긴 날 + 5일 연속 훈련으로 다리에 부하가 쌓인 날에 켜집니다.
     * 통증·연속 피로가 있으면 깊은 풀 런지 대신 보폭 70%·뒤꿈치 롤링·2단 복귀로 자동 하향(guarded). */
    var lunge = lungeGuide(painList, realWeak, {
      note: noteText, level: level, todayPains: painToday, painLast: painLast,
      intensity: intensity, minutes: minutes, streakDays: streakDays, pause: legPauseToday
    });
    /* 랠리-휴식 1:2 인터벌 페이스 (bm-v1.194.0) — 컨디션 4 이하·메모(체력·숨·지구력·인터벌)·
     * 고부하(강도 8+와 90분+, 또는 5일 연속과 겹친 날)에 켜집니다.
     * 컨디션 낮음·고부하 날은 랠리 수를 줄이고 휴식을 20~30초로 늘립니다(guarded). */
    var interval = intervalGuide({
      cond: cond, intensity: intensity, minutes: minutes, note: noteText, level: level,
      discipline: discipline, streakDays: streakDays, todayPains: painToday, pause: legPauseToday
    });
    /* 복귀 위치 · 로테이션 (bm-v1.197.0) — 단식/복식 프로필 · 약점(풋워크·수비·드라이브·클리어·리시브) ·
     * 메모(복귀·센터·로테이션·전환) · 오늘 2경기 · 고부하·5일 연속에 켜집니다.
     * 같은 '위치'라도 단식은 중앙 복귀, 복식은 쳐서 좌우·전후 전환으로 드릴이 갈립니다. */
    var rotation = recoveryRotationGuide(painList, realWeak, {
      discipline: discipline, note: noteText, level: level, games: gsum.count,
      intensity: intensity, minutes: minutes, streakDays: streakDays,
      todayPains: painToday, todayWeak: todayWeak, pause: legPauseToday
    });
    /* 네트 헤어핀 · 그립 전환 (bm-v1.197.0) — 약점 '헤어핀'이나 메모(헤어핀·네트·그립·푸시·언더)에 켜지고,
     * 손목·팔꿈치·어깨·손가락 통증이 있으면 그립 힘을 더 빼고 개수를 줄입니다(guarded). */
    var netGrip = netGripGuide(painList, realWeak, {
      note: noteText, level: level, todayPains: painToday, painLast: painLast
    });
    /* 드라이브 · 백핸드 전환 / 백핸드 엘보 · 어깨 보호 (bm-v1.200.0)
     *   entry = 오늘 기록(약점·메모·완료훈련·컨디션·강도·통증), profile = { level, discipline }.
     *   · 드라이브·백핸드 전환: 약점·메모·완료훈련 키워드 또는 복식/혼복 + 컨디션·강도 기록.
     *   · 백핸드 엘보·어깨 보호: 팔꿈치·손목·전완·어깨 통증 또는 백핸드·하이클리어 약점 + 강도 8+·컨디션 5 이하. */
    var guideEntry = {
      weakness: realWeak, todayWeak: todayWeak, note: noteText, plan: planText, done: done,
      cond: cond, intensity: intensity, minutes: minutes, pain: painList, todayPains: painToday
    };
    var guideProfile = { level: level, discipline: discipline };
    var driveBackhand = driveBackhandGuide(guideEntry, guideProfile);
    var backhandElbow = backhandElbowGuide(guideEntry, guideProfile);
    /* 서브 · 3구 주도권 / 발목 염좌 예방 · 균형 훈련 (bm-v1.203.0)
     *   · 서브·3구 주도권: 약점·메모·완료훈련에 서브·3구·주도권·숏서브·롱서브. 단식/복식 분기 + 급수 3단계.
     *   · 발목 균형: 발목·아킬레스·염좌·접질림·착지·스텝 키워드 또는 컨디션 4 이하. 급성 통증·붓기는 중단·진료 안내. */
    var serveThirdShot = serveThirdShotGuide(guideEntry, guideProfile);
    var ankleBalance = ankleBalanceGuide(guideEntry, guideProfile);
    /* 드롭·클리어 위장 / 무릎 슬개건 · 착지 부하 관리 (bm-v1.205.0)
     *   · 드롭·클리어 위장: 약점·메모·완료훈련에 드롭·클리어·위장·같은 폼·슬로우드롭·패스트드롭·어택클리어. 단식/복식 분기 + 급수 3단계.
     *   · 무릎 슬개건: 일반 상태는 주 2~3회 예방 루틴, 키워드·무릎 통증은 상세 안내, 급성 붓기·잠김·극심한 통증은 중단·진료 안내. */
    var dropClearDisguise = dropClearDisguiseGuide(guideEntry, guideProfile);
    var kneePatellar = kneePatellarGuide(guideEntry, guideProfile);
    /* 스매시 수비 · 블로킹 & 리프트 / 고관절 · 내전근 런지 보호 (bm-v1.210.0)
     *   · 스매시 수비: 약점·메모·훈련계획에 수비·리시브·블로킹·블록·리프트·스매시 → 급수 3단계 × 단식/복식,
     *     없어도 base 단계 기본 접힘 카드로 열람 가능. 어깨·팔꿈치·손목·무릎·발목 통증·컨디션 4 이하는
     *     제자리 가벼운 블로킹(강도 60%) 가드.
     *   · 고관절·내전근: 일반 상태는 주 2~3회 8분 예방(prevent), 고관절·사타구니·내전근·서혜부·허벅지 안쪽·가랑이
     *     키워드는 상세(detail), 통증·뻐근·당김은 등척성 스쿼즈 위주(pain·guarded), 급성 파열 의심은 즉시 중단·진료(acute·guarded). */
    var smashDefense = smashDefenseGuide(guideEntry, guideProfile);
    var hipGroinAdductor = hipGroinAdductorGuide(guideEntry, guideProfile);
    /* 햄스트링 보호 · 노르딕 편심 / 서브 리시브 · 4구 압박 & 전환점 (bm-v1.215.0)
     *   · 햄스트링 보호: prevent(주 2회 10~12분 예방) / detail(햄스트링·허벅지 뒤·엉덩이·좌상 키워드) /
     *     pain(통증·뻐근·당김 — 가벼운 브리지·스트레칭, guarded) / acute(즉시 중단·진료, guarded).
     *     컨디션 4 이하도 고강도 스프린트·풀 노르딕을 빼고 가벼운 브리지·스트레칭(guarded).
     *   · 서브 리시브·4구: 약점·메모·훈련계획에 리시브·4구·전환·네트 샷·푸시·플랫 드라이브·짧은 서브가 있으면
     *     weak/note/plan, 없어도 base 단계 기본 접힘 카드. 급수 3단계 × 단식/복식.
     *     컨디션 4 이하·무릎·발목·허리·손목·어깨·팔꿈치 통증이면 제자리 안정된 네트 리시브(강도 60%) 가드. */
    var hamstringNordic = hamstringNordicGuide(guideEntry, guideProfile);
    var serveReturnPress = serveReturnPressGuide(guideEntry, guideProfile);
    /* 팔꿈치 외측 보호 · 테니스 엘보 & 전완 신장성 강화 / 네트 헤어핀 · 리프트 전환 & 전위 압박 (bm-v1.219.0)
     *   · 팔꿈치 외측: prevent(6주 코스 신장성·스트레칭·그립 두께·밴드) / detail(팔꿈치·외측·테니스 엘보·전완 키워드) /
     *     pain(오늘 팔꿈치 통증·메모 통증 — 강한 스매시·백핸드·드라이브 제외, guarded) /
     *     acute(욱신거림·물건 들기·악력 통증 — 오늘 훈련 중단·정형외과 진료, guarded).
     *     컨디션 4 이하도 강한 스윙·무거운 신장성 무게를 빼고 가벼운 신장성·스트레칭(강도 60%) 가드.
     *   · 네트 플레이: 약점·메모·훈련계획에 네트·헤어핀·리프트·전위·드롭·푸시·크로스가 있으면 weak/note/plan,
     *     없어도 base 기본 접힘 카드. 급수 3단계 × 단식/복식.
     *     컨디션 4 이하·무릎·발목·아킬레스건 통증이면 깊은 전위 런지 대신 제자리·얕은 리프트(강도 60%) 가드. */
    var elbowLateral = elbowLateralGuide(guideEntry, guideProfile);
    var netPlayTransition = netPlayTransitionGuide(guideEntry, guideProfile);
    /* 손목·TFCC·척측 통증 보호 / 드롭샷·리버스 슬라이스 감각 & 준비 자세 통일 (bm-v1.225.0)
     *   · 손목·TFCC: prevent(4단계 예방 루틴) / detail(손목·손·TFCC·척측·손바닥·손등 키워드) /
     *     pain(오늘 손목 통증·메모 통증 — 강한 스매시·백핸드·손목 비틀기 제외, guarded) /
     *     acute(욱신거림·붓기·비틀기/쥐기 불가 — 오늘 훈련 중단·척측 보조기 고정 준비·정형외과 진료, guarded).
     *     컨디션 4 이하도 강한 스윙·무거운 그립을 빼고 가벼운 안정근·유연성(강도 60%) 가드.
     *   · 드롭샷 위장: 약점·메모·훈련계획에 드롭·슬라이스·커트·드롭샷·컷·페이크·속임수 → weak/note/plan,
     *     없어도 base 기본 접힘 카드. 급수 3단계 × 단식/복식.
     *     컨디션 4 이하·어깨·팔꿈치·손목 통증이면 풀파워 스매시·오버헤드 스윙 대신 폼 체크(강도 60%) 가드. */
    var wristTfcc = wristTfccGuide(guideEntry, guideProfile);
    var dropShotDisguise = dropShotDisguiseGuide(guideEntry, guideProfile);
    /* 발바닥·족저근막 보호 & 발 아치·내재근 강화 / 복식 로테이션·공수 전환 & 전·후위 포지셔닝 (bm-v1.228.0)
     *   · 족저근막: prevent(4단계 예방 루틴) / detail(발바닥·족저·족저근막·아치·뒤꿈치·아침 첫발 키워드) /
     *     pain(오늘 발바닥 통증·메모 통증 — 점프 스매시·깊은 런지·연속 스플릿 스텝 제외, guarded) /
     *     acute(욱신거림·붓기·보행 파행·디딜 수 없음 — 오늘 훈련 중단·냉찜질·정형외과 진료, guarded).
     *     컨디션 4 이하도 점프 스매시·깊은 런지·연속 스플릿 스텝을 빼고 가벼운 단족근·스트레칭(강도 60%) 가드.
     *   · 복식 로테이션: 약점·메모·훈련계획에 복식·로테이션·사이드바이사이드·전위·후위·파트너·전후진·공수 전환 →
     *     weak/note/plan, 없어도 base 기본 접힘 카드. 급수 3단계 × 단식/복식.
     *     컨디션 4 이하·무릎·발목·아킬레스건·발바닥·허리 통증이면 제자리 대형 확인(강도 60%) 가드. */
    var plantarFascia = plantarFasciaGuide(guideEntry, guideProfile);
    var doublesRotation = doublesRotationGuide(guideEntry, guideProfile);
    /* 허리·요추 과부하 보호·코어 안정화 & 회전 지구력 / 상대 시선·타구음 예측 & 반응 속도 (bm-v1.230.0)
     *   · 허리·코어: prevent(3단계 예방 안내) / detail(허리·요통·요추·디스크·골반·척추·등허리 키워드) /
     *     load(점프·스매시·과신전 고부하·편측 회전 불균형 신호) / pain(오늘 허리 통증·메모 통증 — 급성 완화, guarded) /
     *     acute(다리 저림·방사통·수면 중 통증·전방 굴곡 시 급성 악화 — 즉시 중단·병원 진료, guarded).
     *     컨디션 4 이하도 점프 스매시·과신전을 빼고 가벼운 코어 안정화(강도 60%) 가드.
     *   · 시선·타구음 예측: 약점·메모·훈련계획에 반응·예측·시선·타이밍·늦음·페인트·속음·리시브·서브·눈·타구음·스타트 →
     *     weak/note/plan, 없어도 base 기본 접힘 카드. 급수 3단계(초심~D조 / C조~B조 / A조~자강·선수부).
     *     컨디션 4 이하·관절 통증이면 제자리 시선 고정·타구음 듣기(강도 60%) 가드. */
    var lumbarCore = lumbarCoreGuide(guideEntry, guideProfile);
    var gazeAnticipation = gazeAnticipationGuide(guideEntry, guideProfile);
    /* 다리 통증으로 하체 드릴을 쉬는 날 — 위 세 카드는 진단(왜)만 남기고 드릴 목록은 접습니다.
     *  · 화면('자세히 보기')은 카드마다 '쉬어요'를 세 번 반복하지 않고,
     *    한 장(pauseBlock)에서 무엇을 왜 쉬는지 한 번에 알려 줍니다.
     *  · 통증이 3/10 이하로 내려오면 다시 시작할 순서(제자리 착지 → 스플릿 스텝 → 리시브)도 함께 적습니다. */
    var pause = { on: false, areas: [], cards: [], landing: false };
    if (legPauseToday) {
      var pausedCards = [];
      if (landing.on) { landing.paused = true; pausedCards.push('점프 착지 교정'); }
      if (pushOff.on) { pushOff.paused = true; pausedCards.push('스플릿 스텝·첫발'); }
      if (serveReturn.on) { serveReturn.paused = true; pausedCards.push('리시브 첫발'); }
      if (splitStep.on) { splitStep.paused = true; pausedCards.push(SPLIT_STEP.title); }
      if (lunge.on) { lunge.paused = true; pausedCards.push(LUNGE_BRAKE.title); }
      if (interval.on) { interval.paused = true; pausedCards.push(INTERVAL_PACE.title); }
      if (rotation.on) { rotation.paused = true; pausedCards.push(RECOVERY_ROTATION.title); }
      if (pausedCards.length) {
        pause = { on: true, areas: painToday.slice(0, 2), cards: pausedCards, landing: !!landing.paused };
      }
    }
    /* 어깨 안쪽 회전·감속 프로그램 (bm-v1.162.0) — 어깨 통증·메모(어깨)나 머리 위 샷을 센·긴 날에 켜집니다.
     * 오늘의 어깨 브레이크와 같은 스트레칭은 '한 번만' 하라고 카드 안에서 밝힙니다. */
    var gird = girdDecelGuide(painList, realWeak, {
      intensity: intensity, minutes: minutes, note: noteText, level: level,
      todayPains: painToday, painLast: painLast, brakeOn: shoulderBrake.on
    });
    /* 같은 자세, 다른 타구 — 기만 (bm-v1.169.0)
     * 드롭·클리어 약점이거나 메모에 기만(속임·페이크) 이야기가 있을 때 켜집니다.
     * 오늘 고른 약점이면 진단 앞쪽에 한 줄, 메모로 켜진 날은 카드로만(진단 여섯 줄을 밀지 않게). */
    var deception = deceptionGuide(painList, realWeak, {
      note: noteText, level: level, todayPains: painToday
    });
    /* 백핸드 하이클리어 — 어깨 회전 · 짧은 끊어치기 (bm-v1.175.0)
     * 약점(클리어·백핸드·하이클리어·드롭·수비)이나 메모(백핸드·백클리어·하이클리어)에 켜지고,
     * 오늘 손목·팔꿈치·어깨가 아픈 날은 강한 끊어치기 대신 가벼운 폼·감각만 안내합니다(guarded). */
    var backhand = backhandGuide(painList, realWeak, {
      note: noteText, level: level, todayPains: painToday
    });

    /* ---------- 점수 ---------- */
    var scoreIdx = 60;
    if (cond != null) scoreIdx += cond >= 7 ? 10 : cond <= 4 ? -12 : 3;
    if (intensity != null) scoreIdx += intensity >= 5 && intensity <= 8 ? 8 : intensity >= 9 ? -6 : 0;
    if (minutes != null) scoreIdx += minutes >= 45 ? 8 : minutes < 30 ? -8 : 3;
    var gameResult = gsum.count ? gsum.result
      : (draft.score ? (draft.result || BM.domain.resultFromScore(draft.score)) : '');
    if (draft.score || gsum.count) scoreIdx += gameResult === '승' ? 8 : gameResult === '무' ? 2 : -4;
    if (gsum.count > 2) scoreIdx += 3;            // 여러 경기를 치른 날은 볼륨 보너스
    scoreIdx -= Math.min(18, painToday.length * 6);
    if (done.indexOf('코어') >= 0 || done.indexOf('런닝') >= 0) scoreIdx += 4;
    if (painToday.length && (intensity || 0) >= 8) scoreIdx -= 5;
    if (streakDays >= 5) scoreIdx -= 4;           // 연속 훈련 과부하
    var score = U.clamp(Math.round(scoreIdx), 0, 100);

    /* ---------- 진단 문장 ---------- */
    var insights = [];
    if (ws.total) {
      insights.push({
        icon: 'score',
        label: '최근 ' + ws.total + '경기 ' + ws.wins + '승 ' + ws.losses + '패',
        detail: ws.rate >= 60 ? '흐름이 좋아요. 지금 쓰는 패턴을 유지하세요.'
          : ws.rate >= 40 ? '반반 승부예요. 결정구 하나만 더 만들면 달라집니다.'
            : '점수보다 내용을 보세요. 아래 기본 드릴 2주면 충분히 뒤집힙니다.'
      });
    }
    if (gsum.count > 1) {
      insights.push({
        icon: 'score',
        label: '오늘 ' + gsum.count + '경기 ' + gsum.wins + '승 ' + gsum.losses + '패' + (gsum.draws ? ' ' + gsum.draws + '무' : ''),
        detail: (flow.fade
          ? '마지막 경기에서 점수차가 벌어졌어요. 경기 사이 회복 시간을 먼저 챙고세요.'
          : flow.deuce >= 1
            ? '접전이 ' + flow.deuce + '경기였어요. 후반 2~3점 운영이 이 경기들의 승부처였습니다.'
            : gsum.wins >= gsum.losses
              ? '여러 경기를 치렀어요. 이긴 경기에서 통한 샷 하나를 다음에도 그대로 써 보세요.'
              : '여러 경기 중 내용이 좋았던 한 경기를 기준으로 다음 훈련을 잡아 보세요.')
      });
    }
    /* 마무리(접전) 성적 — 점수만으로 셀 수 있는 유일한 '막판 운영' 지표
     * [BARR16] 한 번도 앞서지 못한 경기는 대부분 지고, 중반~후반 1점차로는 부족했습니다. */
    if (flow.clutch && flow.clutch.games >= 2 && flow.clutch.games < flow.count) {
      var clutch = flow.clutch;
      insights.push({
        icon: 'score',
        label: '접전 ' + clutch.games + '경기 ' + clutch.wins + '승 ' + clutch.losses + '패',
        detail: clutch.rate >= 60
          ? '끝까지 간 경기를 잘 잡았어요. 마지막 3~4점에서 한 선택(서브·리시브 코스)을 그대로 반복하세요.'
          : clutch.rate >= 40
            ? '반반이에요. 마지막 3점은 어떤 서브로 시작할지 미리 정해 두면 흔들리지 않아요.'
            : '아쉽게 놓친 경기가 많아요. ' + GAME_PHASE.phases[1][0] + '~' + GAME_PHASE.phases[1][1] +
              '점 구간에서 ' + GAME_PHASE.targetLead + '점 이상 앞서 두는 걸 이번 주 목표로 잡아 보세요.'
      });
    }
    if (cond != null && intensity != null) {
      var gap = intensity - cond;
      insights.push({
        icon: 'gauge',
        label: '컨디션 ' + cond + ' / 강도 ' + intensity,
        detail: gap >= 3 ? '몸 상태보다 강도가 높아요. 오늘은 세트 수를 20% 줄이세요.'
          : cond <= 4 ? '회복이 먼저인 날이에요. 가볍게 20~30분만.'
            : gap <= -2 ? '여유가 있어요. 마지막에 스매시 드릴을 한 세트 더 붙여도 좋습니다.'
              : '컨디션과 강도가 잘 맞았어요.'
      });
    } else if (cond != null) {
      insights.push({ icon: 'gauge', label: '컨디션 ' + cond, detail: cond <= 4 ? '회복 위주로 짧게.' : '좋은 상태예요. 집중 훈련 가능.' });
    }
    if (minutes != null) {
      insights.push({
        icon: 'clock',
        label: '운동 ' + minutes + '분',
        detail: minutes < 30 ? '워밍업만 하다 끝나기 쉬운 시간이에요. 15분만 더 채워 보세요.'
          : minutes > 120 ? '긴 훈련이었어요. 내일은 회복일에 가깝게 가져가세요.'
            : '적당한 볼륨이에요.'
      });
    }
    /* 오늘 몸·머리에서 먼저 챙길 두 가지 — 수분과 정신 피로 (bm-v1.101.0) */
    if (hydration.on) {
      insights.push({ icon: 'clock', label: '수분 보충', detail: hydration.brief });
    }
    if (mental.on) {
      insights.push({ icon: 'gauge', label: '머리 피로', detail: mental.brief });
    }
    /* 경기 사이 회복·보충 — 하루 2경기 이상인 날 한 줄 (bm-v1.151.0) */
    if (between.on) {
      insights.push({ icon: 'clock', label: '경기 사이 회복', detail: between.brief });
    }
    if (repeatedPain.length) {
      insights.push({
        icon: 'alert',
        label: '반복 통증: ' + repeatedPain.join(', '),
        detail: PAIN_RULE.stop + ' 최근 4주에 2회 이상 나온 부위라 오늘은 그 동작을 빼고, 다시 아프면 그 세트에서 끝내세요.'
      });
    } else if (painToday.length) {
      insights.push({
        icon: 'alert',
        label: '오늘 통증: ' + painToday.join(', '),
        detail: PAIN_RULE.stop + ' ' + PAIN_RULE.next
      });
    }
    /* 오늘 어깨에 부하가 큰 날 — 코트 뒤 세 동작으로 마무리 (bm-v1.143.0) */
    if (shoulderBrake.on) {
      insights.push({
        icon: shoulderBrake.level === 'pain' || shoulderBrake.level === 'note' ? 'alert' : 'gauge',
        label: '어깨 브레이크',
        detail: shoulderBrake.brief
      });
    }
    /* 발목을 접질렸거나 발목이 아픈 날 — 균형 3단계 (bm-v1.151.0) */
    if (ankle.on && ankle.level === 'note') {
      insights.push({ icon: 'alert', label: '발목 균형', detail: ankle.brief });
    }
    /* 몸통 코어·스플릿 스텝 (bm-v1.156.0)
     *   통증·오늘 고른 약점으로 켜진 카드는 아래 splice에서 앞으로 올리고, 여기서는
     *   그 밖의 날(피로·기본 약점)만 뒤에 붙입니다 — 진단 여섯 줄을 밀어내지 않게. */
    if (trunk.on && trunk.level !== 'pain' && trunk.level !== 'past') {
      insights.push({ icon: 'gauge', label: trunk.title, detail: trunk.brief });
    }
    if (pushOff.on && !pushOff.paused && pushOff.level !== 'knee') {
      insights.push({ icon: 'weak', label: '스플릿 스텝 첫발', detail: pushOff.brief });
    }
    if (streakDays >= 3) {
      insights.push({ icon: 'fire', label: streakDays + '일 연속 기록', detail: streakDays >= 5 ? '대단해요. 다만 5일 넘으면 하루는 완전 휴식이 실력에 더 좋습니다.' : '꾸준함이 제일 큰 무기예요.' });
    }
    if (weakCounts.length) {
      insights.push({
        icon: 'weak',
        label: '자주 나온 약점: ' + weakCounts.slice(0, 2).map(function (w) { return w.name; }).join(', '),
        detail: '최근 30일 기록 기준이에요. 아래 추천드릴이 이 기술에 맞춰져 있습니다.'
      });
    }
    if (load.zone === 'missing') {
      insights.push({
        icon: 'clock',
        label: '주간 부하 · 시간 미입력',
        detail: '운동 시간(분)을 적으면 최근 7일 부하를 직전 4주 평균과 비교해 계산해 드려요.'
      });
    } else if (load.zone) {
      insights.push({
        icon: 'clock',
        label: '주간 부하 ' + load.ratio + '배 (' + (load.zone === 'spike' ? '급증' : load.zone === 'watch' ? '조금 높음' : load.zone === 'low' ? '적음' : '적정') + ')',
        detail: load.zone === 'spike' || load.zone === 'watch'
          ? '직전 4주 평균과 비교한 최근 7일 부하예요. 늘리는 속도를 먼저 보세요.'
          : load.zone === 'low'
            ? '쉬엄쉬엄 쌓인 주예요. 다음 주에 10% 이내로 올려 보세요.'
            : '부하가 평소 범위 안에 있어요. 이 속도를 유지하세요.'
      });
    }
    if (pace.level === 'brake') {
      /* 2026-12-11 18:00 점검 — 바로 위 '오늘 통증' 줄과 같은 문장·같은 부위가 두 번 나오던 자리.
       *  · 중단 기준 문장(PAIN_RULE.stop)은 통증 줄이 이미 말하므로 강도 줄에서는 덜어 냅니다.
       *  · 라벨의 '· 통증 아킬레스건'도 통증 줄과 겹쳐, 다른 이유(부하 급증·연속 훈련)만 남깁니다. */
      var paceDetail = pace.text;
      if ((painToday.length || repeatedPain.length) && paceDetail.indexOf(PAIN_RULE.stop) === 0) {
        paceDetail = paceDetail.slice(PAIN_RULE.stop.length).replace(/^\s+/, '');
      }
      var paceReasons = pace.reasons.filter(function (r) {
        return !((painToday.length || repeatedPain.length) && String(r).indexOf('통증') === 0);
      });
      insights.unshift({
        icon: 'gauge',
        label: '강도 조절' + (paceReasons.length ? ' · ' + paceReasons[0] : ''),
        detail: paceDetail
      });
    }
    /* 피로 점프 경고는 '강도 조절' 바로 뒤에 — 둘 다 있으면 맨 앞은 브레이크 문구가 지킵니다 */
    if (jump.on) {
      insights.splice(pace.level === 'brake' ? 1 : 0, 0, {
        icon: 'alert',
        label: '피로 점프 주의',
        detail: jump.reason
      });
    }
    /* 스매시가 뜨거나 네트에 걸리는 날 — 타점 → 다리 점프 힘 순서로 (bm-v1.144.0)
     * 오늘 직접 적은 문제라 '강도 조절·피로 점프' 바로 뒤, 몸 상태 줄보다 앞에 둡니다. */
    if (smashPoint.on) {
      insights.splice((pace.level === 'brake' ? 1 : 0) + (jump.on ? 1 : 0), 0, {
        icon: 'weak',
        label: '스매시 타점·점프 힘',
        detail: smashPoint.short || smashPoint.brief
      });
    }
    /* 허리 통증 — 몸통 코어를 앞쪽에 (bm-v1.156.0). 오늘 고른 약점·피로로 켜진 날은 뒤에 붙어 있습니다. */
    var frontAt = (pace.level === 'brake' ? 1 : 0) + (jump.on ? 1 : 0) + (smashPoint.on ? 1 : 0);
    if (trunk.on && (trunk.level === 'pain' || trunk.level === 'past')) {
      insights.splice(frontAt++, 0, { icon: 'alert', label: trunk.title, detail: trunk.brief });
    }
    if (pushOff.on && !pushOff.paused && pushOff.level === 'knee') {
      insights.splice(frontAt++, 0, { icon: 'alert', label: '스플릿 스텝 첫발', detail: pushOff.brief });
    }
    /* 리시브 첫발 0.18초 (bm-v1.162.0) — 오늘 직접 고른 약점일 때만 앞쪽에.
     * 경기 흐름·메모로 켜진 날은 카드로만 보여 줘 진단 여섯 줄을 밀어내지 않습니다. */
    if (serveReturn.on && !serveReturn.paused && serveReturn.level === 'skill') {
      insights.splice(frontAt++, 0, { icon: 'weak', label: '리시브 첫발', detail: serveReturn.brief });
    }
    /* 기만 — 같은 자세, 다른 타구 (bm-v1.169.0) — 오늘 직접 고른 약점(드롭·클리어)일 때만 앞쪽에.
     * 2026-12-18 18:00 점검 — 지난 일지의 약점(realWeak)으로 켜진 날까지 '오늘 고른 약점'처럼
     *   앞·상단에 올라오면 정작 오늘 고른 약점 카드를 밀어냅니다. 오늘 기록(todayWeak·메모)으로
     *   켜졌는지 따로 봅니다. */
    var deceptionToday = !!(deception.on && (
      todayWeak.some(function (w) { return DECEPTION.skillWords.some(function (k) { return String(w).indexOf(k) >= 0; }); }) ||
      DECEPTION.noteWords.some(function (k) { return noteText.indexOf(k) >= 0; }
    )));
    if (deception.on && deceptionToday) {
      insights.splice(frontAt++, 0, { icon: 'weak', label: '기만 — 같은 자세, 다른 타구', detail: deception.brief });
    }
    if (deception.on && !deceptionToday) {
      insights.push({ icon: 'weak', label: '기만 — 같은 자세, 다른 타구', detail: deception.brief });
    }
    /* 백핸드 하이클리어 (bm-v1.175.0) — 오늘 고른 약점이면 앞쪽에 한 줄, 메모로 켜진 날은 뒤에.
     * 같은 클리어·드롭 약점에 기만 카드도 함께 켜질 수 있어 두 줄이 겹치지 않게 짧게 적습니다.
     * 2026-12-18 18:00 점검 — 손목·팔꿈치·어깨 통증으로 가드된 날(guarded)에는
     *   '백핸드 하이클리어'를 요약 태그·진단에 올리지 않습니다. '백핸드 엘보·어깨 보호'가
     *   오늘 백핸드 하이클리어·스매시를 빼라고 안내하는데 같은 줄이 추천처럼 보이면 서로 부딪힙니다.
     *   가드된 카드는 '자세히 보기'의 동작·드릴 카드(가벼운 폼·감각)에만 남습니다. */
    if (backhand.on && !backhand.guarded && backhand.level === 'weak') {
      insights.splice(frontAt++, 0, { icon: 'weak', label: BACKHAND_CLEAR.title, detail: backhand.brief });
    }
    if (backhand.on && !backhand.guarded && backhand.level !== 'weak') {
      insights.push({ icon: 'weak', label: BACKHAND_CLEAR.title, detail: backhand.brief });
    }
    /* 스플릿 스텝 타이밍 (bm-v1.180.0) — 기존 '스플릿 스텝 첫발'(반대발 밀기)과는 다른 라벨로 한 줄.
     * 진단은 여섯 줄이라 앞자리를 밀지 않고 뒤에 붙입니다(pin으로 오늘 카드 자리를 지킴) —
     * 오늘 고른 풋워크·메모·통증·고강도가 다른 카드와 겹치는 날에도 오늘 통증·허리 카드가 먼저 서게요. */
    if (splitStep.on && !splitStep.paused) {
      insights.push({ icon: splitStep.guarded ? 'alert' : 'weak', label: SPLIT_STEP.title, detail: splitStep.brief });
    }
    /* 전위 런지 착지·무릎·발목 보호 (bm-v1.184.0) — 오늘 고른 약점이면 앞쪽에 한 줄, 그 밖(메모·통증·피로)은 뒤에.
     * 라벨은 기존 '스플릿 스텝'(뜨는 타이밍)과 구분되게 '전위 런지 착지'로 적습니다. */
    if (lunge.on && !lunge.paused && lunge.level === 'weak' && !lunge.guarded) {
      insights.splice(frontAt++, 0, { icon: 'weak', label: '전위 런지 착지', detail: lunge.brief });
    }
    if (lunge.on && !lunge.paused && (lunge.level !== 'weak' || lunge.guarded)) {
      insights.push({ icon: lunge.guarded ? 'alert' : 'gauge', label: '전위 런지 착지', detail: lunge.brief });
    }
    /* 랠리-휴식 1:2 인터벌 페이스 (bm-v1.194.0) — 컨디션·메모·고부하로 켜진 날 한 줄.
     * 컨디션 저하·고부하는 '오늘 몸 상태' 자리(frontAt)에 끼워 여섯 줄 안에 남기고,
     * 메모로만 켜진 날은 뒤에 붙여 pin(3번)으로 자리를 지킵니다. */
    if (interval.on && !interval.paused) {
      var ivIns = { icon: interval.guarded ? 'alert' : 'gauge', label: INTERVAL_PACE.title, detail: interval.brief };
      if (interval.level === 'load') {
        /* 고부하는 맨 앞 두 줄(컨디션·운동) 뒤 오늘 몸 상태 자리에 끼우고,
         * 컨디션 저하·메모는 뒤에 붙여 pin(3번)으로 빈자리를 채웁니다
         * (컨디션이 아주 낮은 날 수분·머리 피로 같은 안전 줄을 밀지 않게). */
        var ivAt = Math.min(insights.length, frontAt + 2);
        insights.splice(ivAt, 0, ivIns);
        frontAt = Math.max(frontAt, ivAt + 1);
      } else insights.push(ivIns);
    }
    /* 복귀 위치 · 로테이션 (bm-v1.197.0) — 오늘 고른 약점(풋워크·수비·드라이브·클리어·리시브)이면 pin(3)으로 자리를 지키고,
     * 메모·오늘 경기 수는 3번, 고부하는 2번으로 둡니다. 진단 여섯 줄이 차 있으면 pin이 빈자리를 찾아 올라갑니다.
     * (오늘 통증·강도 줄을 밀어내지 않게 앞자리에 끼워 넣지 않습니다 — 2026-12-17 16시 점검에서 확인)
     * 오늘 하체 통증으로 드릴을 쉬는 날은 진단에도 한 줄을 올리지 않습니다. */
    if (rotation.on && !rotation.paused) {
      insights.push({ icon: rotation.guarded ? 'alert' : (rotation.today ? 'weak' : 'gauge'),
        label: RECOVERY_ROTATION.title, detail: rotation.brief });
    }
    /* 네트 헤어핀 · 그립 전환 (bm-v1.197.0) — 오늘 고른 약점 '헤어핀'이면 pin(3), 손목·팔꿈치 통증으로 그립을 줄이는 날은
     * 경고 톤(pin 0)으로 두고, 메모로만 켜진 날은 뒤에 붙입니다. */
    if (netGrip.on) {
      insights.push({ icon: netGrip.guarded ? 'alert' : 'weak', label: NET_GRIP.title, detail: netGrip.brief });
    }
    /* 드라이브 · 백핸드 전환 — 오늘 고른 약점·메모·완료훈련이면 3번 자리, 복식 주력+기록만이면 뒤(4번)에 붙입니다. */
    if (driveBackhand.on) {
      insights.push({ icon: driveBackhand.guarded ? 'alert' : (driveBackhand.level === 'weak' ? 'weak' : 'gauge'),
        label: DRIVE_BACKHAND.title, detail: driveBackhand.brief });
    }
    /* 백핸드 엘보 · 어깨 보호 — 통증 날은 경고 톤(pin 0)으로 앞에, 약점+고강도/저컨디션은 3번 자리에. */
    if (backhandElbow.on) {
      insights.push({ icon: backhandElbow.level === 'pain' ? 'alert' : 'weak',
        label: BACKHAND_ELBOW.title, detail: backhandElbow.brief });
    }
    /* 서브 · 3구 주도권 / 발목 염좌 예방 · 균형 훈련 (bm-v1.203.0) */
    if (serveThirdShot.on) {
      insights.push({ icon: serveThirdShot.guarded ? 'alert' : (serveThirdShot.level === 'weak' ? 'weak' : 'gauge'),
        label: SERVE_THIRD_SHOT.title, detail: serveThirdShot.brief });
    }
    if (ankleBalance.on) {
      insights.push({ icon: ankleBalance.level === 'acute' ? 'alert' : 'gauge',
        label: ANKLE_BALANCE.title, detail: ankleBalance.brief });
    }
    /* 드롭·클리어 위장 / 무릎 슬개건 (bm-v1.205.0) — 무릎 예방 루틴(prevent)은 진단을 늘리지 않고 카드로만 */
    if (dropClearDisguise.on) {
      insights.push({ icon: dropClearDisguise.guarded ? 'alert' : (dropClearDisguise.level === 'weak' ? 'weak' : 'gauge'),
        label: DROP_CLEAR_DISGUISE.title, detail: dropClearDisguise.brief });
    }
    if (kneePatellar.on && kneePatellar.level !== 'prevent') {
      insights.push({ icon: kneePatellar.level === 'acute' ? 'alert' : 'gauge',
        label: KNEE_PATELLAR.title, detail: kneePatellar.brief });
    }
    /* 스매시 수비 / 고관절 · 내전근 (bm-v1.210.0) — base·prevent 기본 카드는 진단을 늘리지 않고 카드로만 */
    if (smashDefense.on && smashDefense.level !== 'base') {
      insights.push({ icon: smashDefense.guarded ? 'alert' : (smashDefense.level === 'weak' ? 'weak' : 'gauge'),
        label: SMASH_DEFENSE.title, detail: smashDefense.brief });
    }
    if (hipGroinAdductor.on && hipGroinAdductor.level !== 'prevent') {
      insights.push({ icon: (hipGroinAdductor.level === 'acute' || hipGroinAdductor.guarded) ? 'alert' : 'gauge',
        label: HIP_GROIN_ADDUCTOR.title, detail: hipGroinAdductor.brief });
    }
    /* 햄스트링 보호 / 서브 리시브·4구 (bm-v1.215.0) — prevent·base 기본 카드는 진단을 늘리지 않고 카드로만 */
    if (hamstringNordic.on && hamstringNordic.level !== 'prevent') {
      insights.push({ icon: (hamstringNordic.level === 'acute' || hamstringNordic.guarded) ? 'alert' : 'gauge',
        label: HAMSTRING_NORDIC.title, detail: hamstringNordic.brief });
    }
    if (serveReturnPress.on && serveReturnPress.level !== 'base') {
      insights.push({ icon: serveReturnPress.guarded ? 'alert' : (serveReturnPress.level === 'weak' ? 'weak' : 'gauge'),
        label: SERVE_RETURN_PRESS.title, detail: serveReturnPress.brief });
    }
    /* 팔꿈치 외측 / 네트 플레이 (bm-v1.219.0) — prevent·base 기본 카드는 진단을 늘리지 않고 카드로만 */
    if (elbowLateral.on && elbowLateral.level !== 'prevent') {
      insights.push({ icon: (elbowLateral.level === 'acute' || elbowLateral.guarded) ? 'alert' : 'gauge',
        label: ELBOW_LATERAL_LOAD.title, detail: elbowLateral.brief });
    }
    if (netPlayTransition.on && netPlayTransition.level !== 'base') {
      insights.push({ icon: netPlayTransition.guarded ? 'alert' : (netPlayTransition.level === 'weak' ? 'weak' : 'gauge'),
        label: NET_PLAY_TRANSITION.title, detail: netPlayTransition.brief });
    }
    /* 손목·TFCC / 드롭샷 위장 (bm-v1.225.0) — prevent·base 기본 카드는 진단을 늘리지 않고 카드로만 */
    if (wristTfcc.on && wristTfcc.level !== 'prevent') {
      insights.push({ icon: (wristTfcc.level === 'acute' || wristTfcc.guarded) ? 'alert' : 'gauge',
        label: WRIST_TFCC_LOAD.title, detail: wristTfcc.brief });
    }
    if (dropShotDisguise.on && dropShotDisguise.level !== 'base') {
      insights.push({ icon: dropShotDisguise.guarded ? 'alert' : (dropShotDisguise.level === 'weak' ? 'weak' : 'gauge'),
        label: DROP_SHOT_DISGUISE.title, detail: dropShotDisguise.brief });
    }
    /* 족저근막 / 복식 로테이션 (bm-v1.228.0) — prevent·base 기본 카드는 진단을 늘리지 않고 카드로만 */
    if (plantarFascia.on && plantarFascia.level !== 'prevent') {
      insights.push({ icon: (plantarFascia.level === 'acute' || plantarFascia.guarded) ? 'alert' : 'gauge',
        label: PLANTAR_FASCIA_LOAD.title, detail: plantarFascia.brief });
    }
    if (doublesRotation.on && doublesRotation.level !== 'base') {
      insights.push({ icon: doublesRotation.guarded ? 'alert' : (doublesRotation.level === 'weak' ? 'weak' : 'gauge'),
        label: DOUBLES_ROTATION_SHIFT.title, detail: doublesRotation.brief });
    }
    /* 허리·코어 / 시선·타구음 예측 (bm-v1.230.0) — prevent·base 기본 카드는 진단을 늘리지 않고 카드로만 */
    if (lumbarCore.on && lumbarCore.level !== 'prevent') {
      insights.push({ icon: (lumbarCore.level === 'acute' || lumbarCore.guarded) ? 'alert' : 'gauge',
        label: LUMBAR_CORE_LOAD.title, detail: lumbarCore.brief });
    }
    if (gazeAnticipation.on && gazeAnticipation.level !== 'base') {
      insights.push({ icon: gazeAnticipation.guarded ? 'alert' : (gazeAnticipation.level === 'weak' ? 'weak' : 'gauge'),
        label: GAZE_ANTICIPATION.title, detail: gazeAnticipation.brief });
    }
    /* 점프 착지 발 각도·아킬레스건 (bm-v1.171.0) — 오늘 고른 약점이면 앞쪽에 한 줄,
     * 오늘 통증·고강도·메모로 켜진 날은 뒤에 붙이고 pin(0·2)으로 자리만 지킵니다.
     * 훈련만 있는 날(train)은 진단을 늘리지 않고 카드로만 보여 줍니다. */
    if (landing.on && !landing.paused && landing.level === 'weak') {
      insights.splice(frontAt++, 0, { icon: 'weak', label: LANDING_ACHILLES.title, detail: landing.brief });
    }
    if (landing.on && !landing.paused && (landing.level === 'pain' || landing.level === 'past')) {
      /* 오늘/최근 통증 줄 바로 뒤에 붙입니다 — 통증 문장을 밀어내지 않고 다음 줄로 읽히게 */
      var painLine = { icon: 'alert', label: LANDING_ACHILLES.title, detail: landing.brief };
      var painAt = -1;
      for (var pi = 0; pi < insights.length; pi++) {
        var pl = String(insights[pi].label || '');
        if (pl.indexOf('오늘 통증') === 0 || pl.indexOf('반복 통증') === 0) painAt = pi;
      }
      if (painAt >= 0) insights.splice(painAt + 1, 0, painLine);
      else insights.push(painLine);
    }
    if (landing.on && !landing.paused && landing.level === 'hard') {
      insights.push({ icon: 'alert', label: LANDING_ACHILLES.title, detail: landing.brief });
    }
    if (landing.on && !landing.paused && landing.level === 'note') {
      insights.push({ icon: 'gauge', label: LANDING_ACHILLES.title, detail: landing.brief });
    }
    if (pace.level === 'brake' && load.zone) {
      /* 부하 조언에도 같은 브레이크 문구를 맨 앞에 둡니다 */
      load.tips = [SELF_PACE.brake].concat(load.tips || []).slice(0, 2);
    }
    /* 12/9 06:00 동호인 점검 — 진단 여섯 줄 안에서 '오늘 저장한 것'을 앞에 세웁니다.
     * 예전에는 지난 일지(12/5)의 약점으로 켜진 '스매시 타점·점프 힘'이 방금 고른
     * '허리(통증) · 풋워크(약점)' 카드보다 앞에 서서, 오늘 적은 내용이 뒤로 밀렸습니다.
     *   순서: 0 오늘 통증 · 1 강도·부하 안전 · 2 오늘 몸 상태 · 3 오늘 고른 약점 · 4 지난 기록 · 5 그 밖
     *   여섯 줄에 들어가 있는 카드는 그대로 두고(지금까지의 보장), 오늘 카드가 지난 기록 카드에
     *   밀려 잘렸을 때만 그 자리를 바꿉니다. */
    var hasWeakWord = function (list, words) {
      return (list || []).some(function (w) {
        return (words || []).some(function (k) { return String(w).indexOf(k) >= 0; });
      });
    };
    var pin = {};
    var pinAt = function (label, p) {
      if (!label) return;
      if (pin[label] == null || p < pin[label]) pin[label] = p;
    };
    if (repeatedPain.length) pinAt('반복 통증: ' + repeatedPain.join(', '), 0);
    if (painToday.length) pinAt('오늘 통증: ' + painToday.join(', '), 0);
    if (trunk.on) pinAt(trunk.title, trunk.level === 'pain' ? 0 : (trunk.level === 'past' ? 4 : 2));
    pinAt('어깨 브레이크', (shoulderBrake.level === 'pain' || shoulderBrake.level === 'note') ? 0 : 2);
    if (pushOff.on) {
      var pushToday = pushOff.level === 'note' ||
        hasWeakWord(todayWeak, PUSH_OFF.footworkWords) || hasWeakWord(todayWeak, PUSH_OFF.forecourtWords);
      pinAt('스플릿 스텝 첫발', pushOff.level === 'knee' ? 0 : (pushOff.level === 'kneePast' ? 4 : (pushToday ? 3 : 5)));
    }
    if (serveReturn.on) {
      var serveToday = hasWeakWord(todayWeak, SERVE_RETURN.skillWords) || hasWeakWord(todayWeak, SERVE_RETURN.driveWords);
      pinAt('리시브 첫발', serveReturn.level === 'note' ? 3 : (serveToday ? 3 : 4));
    }
    /* 기만 카드 — 오늘 고른 약점·메모면 3번 자리, 지난 기록으로만 켜졌으면 4번(지난 기록) 자리 */
    if (deception.on) pinAt('기만 — 같은 자세, 다른 타구', deceptionToday ? 3 : 4);
    /* 백핸드 카드 — 오늘 고른 약점·메모는 3번 자리. 통증으로 가드된 날은 진단에 올리지 않습니다 */
    if (backhand.on && !backhand.guarded) pinAt(BACKHAND_CLEAR.title, 3);
    /* 스플릿 스텝 타이밍 카드 — 오늘 고른 약점·메모는 3번, 오늘 풋워크 고강도는 2번, 지난 기록·통증은 4번 */
    if (splitStep.on && !splitStep.paused) {
      pinAt(SPLIT_STEP.title, splitStep.today ? 3 : (splitStep.level === 'load' ? 2 : (splitStep.level === 'note' ? 3 : 4)));
    }
    /* 런지 착지 카드 — 오늘 통증은 0번, 피로·오늘 고른 약점·메모는 3번, 지난 통증은 4번 */
    if (lunge.on && !lunge.paused) {
      pinAt('전위 런지 착지',
        lunge.level === 'pain' ? 0 : (lunge.level === 'past' ? 4 : 3));
    }
    /* 인터벌 페이스 카드 — 오늘 컨디션 저하는 2번, 강도·시간 고부하는 2번, 메모는 3번 */
    if (interval.on && !interval.paused) {
      pinAt(INTERVAL_PACE.title, interval.level === 'load' ? 2 : 3);
    }
    /* 복귀·로테이션 카드 — 오늘 직접 적은 약점·메모는 3번, 오늘 경기 수는 3번, 고부하는 2번,
     * 지난 기록으로만 켜진 날은 4번(기존 카드를 밀어내지 않게). */
    if (rotation.on && !rotation.paused) {
      pinAt(RECOVERY_ROTATION.title, rotation.level === 'load' ? 2 : (rotation.today ? 3 : 4));
    }
    /* 네트 그립 카드 — 오늘 고른 약점·메모는 3번, 손목·팔꿈치 통증은 0번.
     * 2026-12-24 18:00 점검 — 오늘 고른 약점이 아니고 지난 약점(헤어핀 등)이 손목 통증으로 가드된 것뿐이면
     * 요약 배지 상단(0번)이 아니라 2번 자리로 내려, 오늘 직접 고른 카드(손목·TFCC·드롭·클리어 위장)가 먼저 섭니다. */
    if (netGrip.on) {
      var netGripToday = hasWeakWord(todayWeak, NET_GRIP.weakWords) ||
        NET_GRIP.noteWords.some(function (k) { return noteText.indexOf(k) >= 0; });
      pinAt(NET_GRIP.title, netGrip.guarded ? (netGripToday ? 0 : 2) : 3);
    }
    /* 드라이브·백핸드 전환 — 약점·메모·완료훈련은 3번, 복식 주력+기록만이면 4번, 가드(통증·저컨디션)는 2번.
     * 2026-12-18 18:00 점검 — 오늘 직접 고른 약점(드라이브 등)이 통증으로 가드된 날은
     *   위로 올려 요약 태그·진단 상단에 '드라이브·백핸드 전환'이 함께 서게 합니다. */
    if (driveBackhand.on) {
      var driveToday = hasWeakWord(todayWeak, DRIVE_BACKHAND.weakWords) ||
        DRIVE_BACKHAND.noteWords.some(function (k) { return noteText.indexOf(k) >= 0; }) ||
        done.some(function (x) { return DRIVE_BACKHAND.doneWords.some(function (k) { return String(x).indexOf(k) >= 0; }); });
      pinAt(DRIVE_BACKHAND.title, driveBackhand.guarded
        ? (driveToday ? 1 : 2)
        : (driveBackhand.level === 'doubles' ? 4 : 3));
    }
    /* 백핸드 엘보·어깨 보호 — 통증은 0번(안전), 약점+고강도·저컨디션은 3번.
     * 2026-12-24 18:00 점검 — 손목 통증처럼 더 구체적인 카드(손목·TFCC)가 따로 서는 날에는
     * 이 카드가 요약 배지 상단을 차지하지 않고 2번 자리로 물러납니다(팔꿈치·어깨·전완 통증은 그대로 0번). */
    if (backhandElbow.on) {
      var beMainPain = painToday.some(function (p) { return p === '팔꿈치' || p === '어깨' || p === '전완'; });
      pinAt(BACKHAND_ELBOW.title, backhandElbow.level === 'pain' ? (beMainPain ? 0 : 2) : 3);
    }
    /* 서브·3구 주도권 — 약점·메모·완료훈련은 3번, 가드(통증·저컨디션)는 2번 */
    if (serveThirdShot.on) pinAt(SERVE_THIRD_SHOT.title, serveThirdShot.guarded ? 2 : 3);
    /* 발목 균형 — 급성 통증은 0번(안전), 키워드는 3번, 저컨디션은 2번 */
    if (ankleBalance.on) pinAt(ANKLE_BALANCE.title, ankleBalance.level === 'acute' ? 0 : (ankleBalance.level === 'lowcond' ? 2 : 3));
    /* 드롭·클리어 위장 — 약점·메모·완료훈련은 3번, 가드(통증·저컨디션)는 2번.
     * 2026-12-24 18:00 점검 — 오늘 직접 고른 약점·메모·완료훈련이면 통증으로 가드된 날에도 1번으로 올려
     * 요약 배지에 '오늘 고른 카드'가 서게 합니다(지난 약점으로만 켜진 날은 예전처럼 2·3번). */
    if (dropClearDisguise.on) {
      var dropToday = (dropClearDisguise.why || []).some(function (w) {
        if (/^(메모|완료훈련) /.test(w)) return true;
        if (/^약점 /.test(w)) return todayWeak.indexOf(w.replace(/^약점 /, '')) >= 0;
        return false;
      });
      pinAt(DROP_CLEAR_DISGUISE.title, dropToday ? 1 : (dropClearDisguise.guarded ? 2 : 3));
    }
    /* 무릎 슬개건 — 급성은 0번(안전), 통증·키워드는 3번 (일반 예방 루틴은 진단 줄 없음) */
    if (kneePatellar.on && kneePatellar.level !== 'prevent') {
      pinAt(KNEE_PATELLAR.title, kneePatellar.level === 'acute' ? 0 : 3);
    }
    /* 스매시 수비 — 약점·메모·훈련계획은 3번, 가드(통증·저컨디션)는 2번 (base 기본 카드 없음) */
    if (smashDefense.on && smashDefense.level !== 'base') {
      pinAt(SMASH_DEFENSE.title, smashDefense.guarded ? 2 : 3);
    }
    /* 고관절·내전근 — 급성은 0번(안전), 통증 가드는 2번, 상세·키워드는 3번 (prevent 기본 카드 없음) */
    if (hipGroinAdductor.on && hipGroinAdductor.level !== 'prevent') {
      pinAt(HIP_GROIN_ADDUCTOR.title, hipGroinAdductor.level === 'acute' ? 0 : (hipGroinAdductor.guarded ? 2 : 3));
    }
    /* 햄스트링 — 급성은 0번(안전), 통증·저컨디션 가드는 2번, 상세·키워드는 3번 (prevent 기본 카드 없음) */
    if (hamstringNordic.on && hamstringNordic.level !== 'prevent') {
      pinAt(HAMSTRING_NORDIC.title, hamstringNordic.level === 'acute' ? 0 : (hamstringNordic.guarded ? 2 : 3));
    }
    /* 서브 리시브·4구 — 약점·메모·훈련계획은 3번, 가드(통증·저컨디션)는 2번 (base 기본 카드 없음) */
    if (serveReturnPress.on && serveReturnPress.level !== 'base') {
      pinAt(SERVE_RETURN_PRESS.title, serveReturnPress.guarded ? 2 : 3);
    }
    /* 팔꿈치 외측 — 급성은 0번(안전), 통증·저컨디션 가드는 2번, 상세·키워드는 3번 (prevent 기본 카드 없음) */
    if (elbowLateral.on && elbowLateral.level !== 'prevent') {
      pinAt(ELBOW_LATERAL_LOAD.title, elbowLateral.level === 'acute' ? 0 : (elbowLateral.guarded ? 2 : 3));
    }
    /* 네트 플레이 — 약점·메모·훈련계획은 3번, 가드(통증·저컨디션)는 2번 (base 기본 카드 없음) */
    if (netPlayTransition.on && netPlayTransition.level !== 'base') {
      pinAt(NET_PLAY_TRANSITION.title, netPlayTransition.guarded ? 2 : 3);
    }
    /* 손목·TFCC — 급성은 0번(안전), 오늘 손목 통증은 1번, 저컨디션 가드는 2번, 상세·키워드는 3번.
     * 2026-12-24 18:00 점검 — 오늘 고른 손목 통증 카드가 요약 배지에 서도록 한 칸 올립니다. */
    if (wristTfcc.on && wristTfcc.level !== 'prevent') {
      var wristToday = String((wristTfcc.why || [])[0] || '').indexOf('오늘 ') === 0;
      pinAt(WRIST_TFCC_LOAD.title, wristTfcc.level === 'acute' ? 0 : (wristToday ? 1 : (wristTfcc.guarded ? 2 : 3)));
    }
    /* 드롭샷 위장 — 약점·메모·훈련계획은 3번, 가드(통증·저컨디션)는 2번 (base 기본 카드 없음) */
    if (dropShotDisguise.on && dropShotDisguise.level !== 'base') {
      pinAt(DROP_SHOT_DISGUISE.title, dropShotDisguise.guarded ? 2 : 3);
    }
    /* 족저근막 — 급성은 0번(안전), 통증·저컨디션 가드는 2번, 상세·키워드는 3번 (prevent 기본 카드 없음).
     * 2026-12-26 06:00 점검 — 메모 키워드로 매칭된 가드 카드는 요약 배지 상단에 서게 1번으로 올립니다. */
    if (plantarFascia.on && plantarFascia.level !== 'prevent') {
      pinAt(PLANTAR_FASCIA_LOAD.title, plantarFascia.level === 'acute' ? 0
        : (noteWhyHit(plantarFascia) ? 1 : (plantarFascia.guarded ? 2 : 3)));
    }
    /* 복식 로테이션 — 약점·메모·훈련계획은 3번, 가드(통증·저컨디션)는 2번 (base 기본 카드 없음).
     * 메모 키워드로 매칭된 가드 카드는 2026-12-26 06:00 점검에 따라 1번으로 올립니다. */
    if (doublesRotation.on && doublesRotation.level !== 'base') {
      pinAt(DOUBLES_ROTATION_SHIFT.title, noteWhyHit(doublesRotation) ? 1 : (doublesRotation.guarded ? 2 : 3));
    }
    /* 허리·코어 — 급성은 0번(안전), 통증·저컨디션·부하 주의는 2번, 상세·키워드는 3번 (prevent 기본 카드 없음) */
    if (lumbarCore.on && lumbarCore.level !== 'prevent') {
      pinAt(LUMBAR_CORE_LOAD.title, lumbarCore.level === 'acute' ? 0 : (lumbarCore.guarded ? 2 : (lumbarCore.level === 'load' ? 2 : 3)));
    }
    /* 시선·타구음 예측 — 약점·메모·훈련계획은 3번, 가드(통증·저컨디션)는 2번 (base 기본 카드 없음) */
    if (gazeAnticipation.on && gazeAnticipation.level !== 'base') {
      pinAt(GAZE_ANTICIPATION.title, gazeAnticipation.guarded ? 2 : 3);
    }
    /* 착지 카드 — 오늘 통증은 0번, 고강도는 2번, 오늘 고른 약점은 3번 (같은 rank끼리는 뒤에 붙은 순서) */
    if (landing.on && !landing.paused) {
      pinAt(LANDING_ACHILLES.title,
        (landing.level === 'pain' || landing.level === 'past') ? 0 : (landing.level === 'hard' ? 2 : 3));
    }
    if (smashPoint.on) pinAt('스매시 타점·점프 힘', (smashPoint.level === 'note' || hasWeakWord(todayWeak, SMASH_POINT.weakWords)) ? 3 : 4);
    function noteWhyHit(guide) {
      return ((guide && guide.why) || []).some(function (w) { return String(w).indexOf('메모 ') === 0; });
    }
    var insRank = function (it) {
      var l = String(it.label || '');
      if (pin[l] != null) return pin[l];
      if (l.indexOf('강도 조절') === 0) return 1;          /* 오늘 강도·부하 브레이크 */
      if (l === '피로 점프 주의') return 1;
      if (l.indexOf('컨디션') === 0 || l.indexOf('운동 ') === 0) return 2;
      if (l === '수분 보충' || l === '머리 피로' || l === '경기 사이 회복') return 2;
      if (l.indexOf('오늘 ') === 0) return 2;              /* 오늘 3경기 2승 */
      if (l.indexOf('접전 ') === 0) return 2;              /* 접전도 오늘 친 경기 */
      if (l.indexOf('최근 ') === 0) return 4;
      if (l.indexOf('자주 나온 약점') === 0) return 4;
      if (l.indexOf('주간 부하') === 0) return 4;
      if (l.indexOf('연속 기록') > 0) return 5;
      return 3;
    };
    var topIns = insights.slice(0, 6);
    /* 2026-12-26 06:00 점검 — 메모 키워드로 매칭된 족저근막·복식 로테이션 카드는 자리(rank>=4 빈칸)가
     * 없어도 자기보다 낮은 순위 자리와 바꿔 요약 배지 상단에 서게 합니다. */
    var noteGuardBoost = {};
    if (plantarFascia.on && plantarFascia.level !== 'prevent' && noteWhyHit(plantarFascia)) {
      noteGuardBoost[PLANTAR_FASCIA_LOAD.title] = true;
    }
    if (doublesRotation.on && doublesRotation.level !== 'base' && noteWhyHit(doublesRotation)) {
      noteGuardBoost[DOUBLES_ROTATION_SHIFT.title] = true;
    }
    /* 2026-12-18 18:00 점검 — 밀려난 후보가 여럿일 때 순위(r)가 높은(숫자가 작은) 후보부터
     *   자리를 잡게 합니다. 예전에는 뒤에 붙은 순서대로라 낮은 순위 후보가 빈 자리를 먼저 차지해
     *   오늘 통증(백핸드 엘보)·오늘 고른 약점(드라이브 전환) 카드가 한 장만 들어오고 잘렸습니다. */
    /* 2026-12-24 18:00 점검 — 오늘 직접 고른 두 카드(손목·TFCC, 드롭·클리어 위장)는
     * 여섯 줄 밖으로 밀려 상단 요약 배지에서 빠지지 않게, r>=4 빈 자리가 없으면 자기보다 순위가 낮은
     * 자리 중 가장 낮은 곳과 바꿔 들어갑니다(r=3으로 묶인 카드는 보호). 그 밖의 후보는 예전처럼 r>=4 자리만. */
    var todayDirect = {};
    if (wristTfcc.on && wristTfcc.level !== 'prevent' && String((wristTfcc.why || [])[0] || '').indexOf('오늘 ') === 0) {
      todayDirect[WRIST_TFCC_LOAD.title] = 1;
    }
    if (dropClearDisguise.on) {
      var dropDirect = (dropClearDisguise.why || []).some(function (w) {
        if (/^(메모|완료훈련) /.test(w)) return true;
        if (/^약점 /.test(w)) return todayWeak.indexOf(w.replace(/^약점 /, '')) >= 0;
        return false;
      });
      if (dropDirect) todayDirect[DROP_CLEAR_DISGUISE.title] = 1;
    }
    insights.slice(6).map(function (it, i) { return { it: it, r: insRank(it), i: i }; })
      .filter(function (c) {
        /* 오늘 통증·오늘 고른 약점·오늘 강도 브레이크만 자리를 바꿉니다 */
        return c.r <= 1 || (c.r === 3 && pin[c.it.label] != null);
      })
      .sort(function (a, b) { return (a.r - b.r) || (a.i - b.i); })
      .forEach(function (cand) {
        var spot = -1;
        for (var fi = topIns.length - 1; fi >= 0; fi--) {
          if (insRank(topIns[fi]) >= 4) { spot = fi; break; }
        }
        if (spot < 0 && (todayDirect[cand.it.label] || noteGuardBoost[cand.it.label])) {
          /* 빈 자리가 없으면 자기보다 순위가 낮은 자리 중 위계가 가장 낮은 곳과 바꿉니다.
           * r=3으로 묶인 카드(오늘 고른 약점·메모)는 건드리지 않습니다.
           * 2026-12-26 06:00 점검 — 메모 키워드로 켜진 족저근막·복식 로테이션 카드(noteGuardBoost)도
           * 같은 방식으로 빈 자리가 없을 때 아래 순위 자리와 바꿔 요약 배지 상단에 서게 합니다. */
          var worst = -1;
          for (var fj = 0; fj < topIns.length; fj++) {
            var sr2 = insRank(topIns[fj]);
            if (sr2 <= cand.r) continue;
            if (sr2 === 3 && pin[topIns[fj].label] != null) continue;
            if (sr2 >= worst) { worst = sr2; spot = fj; }
          }
        }
        if (spot >= 0) topIns[spot] = cand.it;
      });
    insights = topIns.map(function (it, i) { it.at = i; return it; })
      .sort(function (a, b) { return (insRank(a) - insRank(b)) || (a.at - b.at); })
      .map(function (it) { delete it.at; return it; });

    /* ---------- 추천드릴 ---------- */
    var drills = takeDrills(weakSkills, level, 3);
    if (drills.length < 3) {
      var extra = takeDrills(['풋워크', '드라이브', '리시브'], level, 3);
      extra.forEach(function (d) {
        if (drills.length < 3 && !drills.some(function (x) { return x.name === d.name; })) drills.push(d);
      });
    }
    if (drills.length < 3) drills = drills.concat(BASICS.slice(0, 3 - drills.length).map(function (b) {
      return { name: b.name, level: level, method: b.method, sets: setsFor(b, level), point: b.point };
    }));

    /* ---------- 맞춤처방 ---------- */
    var care = { rehab: [], stretch: [], mental: [], warmup: [] };
    /* 통증 부위에 부담이 큰 드릴은 빼고 안전한 드릴로 바꿉니다 (bm-v1.72.0)
     * — 위에서 "무릎 쉬기"라고 해 놓고 아래에서 육각 풋워크를 권하던 모순 제거 */
    var drillSwap = painSafeDrills(drills, painToday, level);
    drills = drillSwap.drills;
    /* 2026-12-26 06:00 점검 — 족저근막 가드(pain·acute·저컨디션 light) 날은 카드에 적은 대로
     * 점프 스매시·깊은 런지·연속 스플릿 스텝 부담 드릴을 빼고 마사지볼·가벼운 단족근·스트레칭으로 바꿉니다. */
    var plantarGuard = plantarGuardActive(plantarFascia);
    var plantarSwap = plantarGuard ? plantarGuardDrills(drills, level) : { drills: drills, swapped: [], note: '' };
    drills = plantarSwap.drills;
    /* 피로가 쌓인 날의 점프·연속 스매시 드릴 → 네트 앞·낮은 스텝 드릴로 교체 (bm-v1.83.0)
     * 통증으로 이미 통째로 바뀐 날은 바꿀 것이 없어 그대로 둡니다. */
    var jumpSwap = jump.on ? jumpSafeDrills(drills, level) : { drills: drills, swapped: [], note: '' };
    drills = jumpSwap.drills;
    /* 컨디션 1~2점('회복이 먼저')이면 고강도 드릴 → 회복·가벼운 기술 점검 (2026-11-30)
     * 통증·피로로 이미 바뀐 드릴도 회복 톤으로 한 번 더 정리합니다. */
    var restSwap = restDayDrills(drills, cond, level);
    drills = restSwap.drills;
    /* 통증 부위·종목에 맞춘 예방 워밍업과 종목별 인터벌 기준 (논문 근거) */
    var prevent = preventionWarmup(painList, discipline);
    var guard = jointGuard(painList, weakSkills, { intensity: intensity, minutes: minutes, note: noteText, load: load, level: level, todayPains: painToday, painLast: painLast });
    /* 전완 회내 교정 — 약점: 스매시·클리어 또는 통증: 팔꿈치·손목일 때 켜집니다 (bm-v1.107.0) */
    var pronation = pronationGuide(painList, weakSkills, level);
    guard.pronation = pronation;
    guard.ankle = ankle;
    /* 종아리·아킬레스 쿨다운 — 발목·종아리·아킬레스 통증, 60분 이상·고강도, 주간 부하로 켜집니다 (bm-v1.91.0) */
    var cool = coolDown(painList, { minutes: minutes, intensity: intensity, load: load });
    /* 선수 7대 훈련 밸런스 · 주간 부하 리듬 (bm-v1.49.0) */
    var balance = proBalance(history, draft);
    var rhythm = loadRhythm(history, draft);
    var loadGuide = disciplineLoadGuide(discipline, level);
    carePains.slice(0, 2).forEach(function (p) {
      var box = INJURY[p];
      if (box) {
        care.rehab = care.rehab.concat(box.rehab);
        care.stretch = care.stretch.concat(box.stretch);
      }
    });
    if (!care.rehab.length) care.rehab = GENERIC_CARE.rehab.slice();
    if (!care.stretch.length) care.stretch = GENERIC_CARE.stretch.slice();
    care.rehab = U.uniq(care.rehab);
    /* 피로 점프 경고가 켜진 날은 '회복' 처방에도 전환 한 줄을 같이 넣습니다 (bm-v1.83.0)
     * — 2026-12-24 06:00 점검: 오늘 고른 부위·기술이 있으면 지난 일지의 '스매시·점프' 약점만으로
     *   켜진 경고는 처방에서 뺍니다(카드·진단은 그대로). */
    var jumpCare = jump.on && ((!todayWeak.length && !painToday.length) ||
      FATIGUE_JUMP.jumpPick.some(function (w) { return todayWeak.indexOf(w) >= 0; }));
    if (jumpCare) care.rehab = U.uniq([FATIGUE_JUMP.rehab].concat(care.rehab));
    /* 통증이 있으면 처방 맨 앞에 '바로 멈추는 기준'을 둡니다(부위별 처방도 그대로 남김) */
    if (painToday.length) care.rehab = U.uniq([PAIN_RULE.stop].concat(care.rehab)).slice(0, 5);
    else care.rehab = care.rehab.slice(0, 4);
    care.stretch = U.uniq(care.stretch).slice(0, 4);
    /* 무릎·허리 연쇄 예방은 스트레칭 처방에도 한 줄로 함께 넣습니다 (bm-v1.83.0)
     * — 오늘 다른 부위를 골랐으면 지난 일지의 무릎·허리 때문에 넣지는 않습니다(2026-12-19 18:00 점검) */
    if (guard.chain && guard.chain.on && (!painToday.length || (guard.chain.painToday || []).length)) {
      care.stretch = U.uniq([FATIGUE_JUMP.chainStretch].concat(care.stretch)).slice(0, 4);
    }
    /* 종아리·아킬레스 쿨다운은 스트레칭·회복 처방에도 한 줄씩 들어갑니다 (bm-v1.91.0)
     * — 2026-12-19 18:00 점검: 오늘 아픈 부위를 골랐으면 처방용 쿨다운도 오늘 고른 부위(carePains) 기준으로
     *   다시 봅니다. 지난 일지의 종아리·아킬레스건만으로 켜지거나, 발목만 고른 날 '아킬레스건은…' 문구가
     *   섞이지 않게 합니다(AI 카드 an.cool 은 지난 기록 안내를 그대로 유지). */
    var careCool = painToday.length
      ? coolDown(carePains, { minutes: minutes, intensity: intensity, load: load })
      : cool;
    if (careCool.on) {
      care.stretch = U.uniq(care.stretch.concat([careCool.stretchLine])).slice(0, 5);
      if (careCool.advice) care.rehab = U.uniq(care.rehab.concat([careCool.advice])).slice(0, 6);
    }
    /* 스매시 타점·점프 힘 (bm-v1.144.0) — 회복 처방에 '타점 되찾기' 한 줄.
     * 오늘 직접 적은 기술 문제라 어깨 브레이크 안내보다 앞에 두어, 통증 날 6줄이 차도 남습니다. */
    if (smashPoint.on && !careTodayOff(smashPoint) && !plantarGuard) {
      care.rehab = U.uniq(care.rehab.concat([smashPoint.drillLine])).slice(0, 6);
    }
    /* 어깨 브레이크 (bm-v1.143.0) — 스트레칭 처방에는 세 동작, 회복 처방에는 그날 강도 안내.
     * 어깨 통증 날은 기존 부위별 회복처방(절반으로 줄이기·냉찜질·진료 기준)을 밀어내지 않게
     * 스트레칭·진단·관절 카드에만 남깁니다. */
    if (shoulderBrake.on && !careTodayOff(shoulderBrake)) {
      care.stretch = U.uniq(care.stretch.concat([shoulderBrake.stretchLine])).slice(0, 6);
      if (shoulderBrake.level !== 'pain') {
        care.rehab = U.uniq(care.rehab.concat([shoulderBrake.rehabLine])).slice(0, 6);
      }
    }
    /* 몸통 코어·허리 보호 (bm-v1.156.0) — 스트레칭 처방은 '허리를 뒤로 젖히는 스트레칭 대신 버티기'로
     * 앞에 두고, 회복 처방에는 그날 강도 안내를 한 줄 더합니다. */
    if (trunk.on && !careTodayOff(trunk)) {
      care.stretch = U.uniq([trunk.stretchLine].concat(care.stretch)).slice(0, 6);
      care.rehab = U.uniq(care.rehab.concat([trunk.rehabLine])).slice(0, 6);
    }
    /* 리시브 첫발 · 어깨 감속 프로그램 (bm-v1.162.0)
     * 기존 여섯 줄(멈춤 기준·부위별 관리·강도 안내)을 밀어내지 않게, 자리가 있을 때만 한 줄 더합니다.
     * 처방 내용은 카드(일지 화면)가 그대로 보여 주고, 통증·부하가 겹쳐 자리가 없으면 카드만 남깁니다. */
    var careAdd = [];
    if (landing.on && !landing.paused && !careTodayOff(landing) && !plantarGuard) careAdd.push(landing.rehabLine);
    if (serveReturn.on && !serveReturn.paused && !careTodayOff(serveReturn)) careAdd.push(serveReturn.rehabLine);
    if (deception.on && !careTodayOff(deception)) careAdd.push(deception.rehabLine);
    if (backhand.on && !careTodayOff(backhand)) careAdd.push(backhand.rehabLine);
    if (splitStep.on && !splitStep.paused && !careTodayOff(splitStep) && !plantarGuard) careAdd.push(splitStep.rehabLine);
    if (lunge.on && !lunge.paused && !careTodayOff(lunge) && !plantarGuard) careAdd.push(lunge.rehabLine);
    if (interval.on && !interval.paused && !careTodayOff(interval)) careAdd.push(interval.rehabLine);
    if (rotation.on && !rotation.paused && !careTodayOff(rotation)) careAdd.push(rotation.rehabLine);
    if (netGrip.on && !careTodayOff(netGrip)) careAdd.push(netGrip.rehabLine);
    if (driveBackhand.on && !careTodayOff(driveBackhand)) careAdd.push(driveBackhand.rehabLine);
    if (backhandElbow.on && !careTodayOff(backhandElbow)) careAdd.push(backhandElbow.rehabLine);
    if (serveThirdShot.on && !careTodayOff(serveThirdShot)) careAdd.push(serveThirdShot.rehabLine);
    if (ankleBalance.on && !careTodayOff(ankleBalance)) careAdd.push(ankleBalance.rehabLine);
    if (dropClearDisguise.on && !careTodayOff(dropClearDisguise)) careAdd.push(dropClearDisguise.rehabLine);
    if (kneePatellar.on && kneePatellar.level !== 'prevent' && !careTodayOff(kneePatellar)) careAdd.push(kneePatellar.rehabLine);
    if (smashDefense.on && smashDefense.level !== 'base' && !careTodayOff(smashDefense)) careAdd.push(smashDefense.rehabLine);
    if (hipGroinAdductor.on && hipGroinAdductor.level !== 'prevent' && !careTodayOff(hipGroinAdductor)) careAdd.push(hipGroinAdductor.rehabLine);
    if (hamstringNordic.on && hamstringNordic.level !== 'prevent' && !careTodayOff(hamstringNordic)) careAdd.push(hamstringNordic.rehabLine);
    if (serveReturnPress.on && serveReturnPress.level !== 'base' && !careTodayOff(serveReturnPress)) careAdd.push(serveReturnPress.rehabLine);
    if (elbowLateral.on && elbowLateral.level !== 'prevent' && !careTodayOff(elbowLateral)) careAdd.push(elbowLateral.rehabLine);
    if (netPlayTransition.on && netPlayTransition.level !== 'base' && !careTodayOff(netPlayTransition)) careAdd.push(netPlayTransition.rehabLine);
    if (wristTfcc.on && wristTfcc.level !== 'prevent' && !careTodayOff(wristTfcc)) careAdd.push(wristTfcc.rehabLine);
    if (dropShotDisguise.on && dropShotDisguise.level !== 'base' && !careTodayOff(dropShotDisguise)) careAdd.push(dropShotDisguise.rehabLine);
    if (plantarFascia.on && plantarFascia.level !== 'prevent' && !careTodayOff(plantarFascia)) careAdd.push(plantarFascia.rehabLine);
    if (doublesRotation.on && doublesRotation.level !== 'base' && !careTodayOff(doublesRotation)) careAdd.push(doublesRotation.rehabLine);
    if (lumbarCore.on && lumbarCore.level !== 'prevent' && !careTodayOff(lumbarCore)) careAdd.push(lumbarCore.rehabLine);
    if (gazeAnticipation.on && gazeAnticipation.level !== 'base' && !careTodayOff(gazeAnticipation)) careAdd.push(gazeAnticipation.rehabLine);
    if (gird.on && gird.level !== 'pain' && !careTodayOff(gird)) careAdd.push(gird.rehabLine);
    if (careAdd.length && care.rehab.length < 6) {
      care.rehab = U.uniq(care.rehab.concat(careAdd)).slice(0, 6);
    }
    if (gird.on && !careTodayOff(gird) && care.stretch.length < 6) {
      care.stretch = U.uniq(care.stretch.concat([gird.stretchLine])).slice(0, 6);
    }
    care.stop = painToday.length ? PAIN_RULE.stop : '';
    /* 수분 카드가 켜진 날은 '회복' 처방에도 한 줄 — 코트에서 바로 쓸 수 있게 (bm-v1.101.0) */
    if (hydration.on) care.rehab = U.uniq(care.rehab.concat([hydration.rehabLine])).slice(0, 6);

    /* 워밍업: 훈련일에는 기본 6단계 중 앞 4개, 통증이 있으면 강도 낮춘 3개 */
    care.warmup = (painToday.length ? WARMUP.slice(0, 4) : WARMUP.slice(0, 5));

    if (ws.rate != null && ws.rate < 40) care.mental.push('오늘 잘된 샷 하나만 떠올려 보세요. 승률은 연습량이 쌓이면 따라옵니다.');
    if (cond != null && cond <= 4) care.mental.push('컨디션이 낮은 날은 "덜 하기"도 훈련입니다. 20분만 하고 끝내도 성공이에요.');
    if (pace.level === 'brake') care.mental.unshift(SELF_PACE.rule);
    if (painToday.length) care.mental.unshift(PAIN_RULE.stop + ' 오늘은 그 부위가 다시 아프지 않은 범위까지만 하세요.');
    if (streakDays >= 5) care.mental.push('5일 넘게 이어졌어요. 내일 하루 쉬면 다음 주 감각이 더 좋아집니다.');
    if (!care.mental.length) {
      care.mental = [
        '좋은 흐름이에요! 오늘 잘된 샷 하나를 떠올리며 마무리하세요.',
        '다음 훈련 목표를 한 가지만 정해 보세요.',
        '경기 후엔 잘한 점 2가지를 먼저 적어 보세요.'
      ];
    }
    /* 머리가 지친 날은 '마음' 처방에 한 줄 — 강도 조절 규칙이 있으면 그 바로 뒤 (bm-v1.101.0) */
    if (mental.on) {
      care.mental = U.uniq(pace.level === 'brake'
        ? care.mental.slice(0, 1).concat([mental.mentalLine], care.mental.slice(1))
        : [mental.mentalLine].concat(care.mental)).slice(0, 3);
    }
    care.mental = U.uniq(care.mental).slice(0, 3);
    /* 2026-12-26 06:00 점검 — 족저근막 가드 날 '저장된 처방'에서 금지 동작을 그대로 권하는 줄
     * (점프 착지 5회·점프 최고점 스매시·런지·스플릿 등)을 거르고, 발바닥·종아리 준비로 바꿉니다. */
    if (plantarGuard) {
      care.rehab = care.rehab.filter(function (s) { return !plantarCareConflict(s); });
      care.stretch = care.stretch.filter(function (s) { return !plantarCareConflict(s); });
      care.warmup = care.warmup.filter(function (s) { return !plantarCareConflict(s); });
      PLANTAR_SAFE_WARMUP.forEach(function (s) { if (care.warmup.indexOf(s) < 0) care.warmup.push(s); });
      if (plantarFascia.rehabLine && care.rehab.indexOf(plantarFascia.rehabLine) < 0) {
        care.rehab = U.uniq([plantarFascia.rehabLine].concat(care.rehab)).slice(0, 6);
      }
    }

    /* ---------- 다음 목표 + 이번 주 루틴 ---------- */
    var focus = weakSkills[0] + ' 정확도 1개';
    if (cond != null && cond <= 4) focus = '회복 (20분 가볍게)';
    else if (painToday.length) {
      /* 하체 통증이면 '가볍게 풋워크' 같은 다음 목표도 다리를 쓰지 않는 쪽으로 (bm-v1.72.0) */
      var lowerPain = painToday.some(function (a) { return PAIN_LOWER_AREAS.indexOf(a) >= 0; });
      focus = painToday[0] + ' 쉬기' + (lowerPain ? ' (오늘은 상체·스트레칭)' : ' + 부담 없는 드릴');
    }
    else if (ws.rate != null && ws.rate < 40) focus = '리시브 안정 + 실수 줄이기';

    var gp = gradePlan(level);
    var week = [
      { day: '다음 훈련', focus: weakSkills[0], menu: drills[0] ? drills[0].name : '기본 스트록' },
      { day: '2회차', focus: weakSkills[1] || '풋워크', menu: drills[1] ? drills[1].name : '육각 풋워크' },
      { day: '3회차', focus: '실전', menu: scoreMode + '점제 게임 2~3경기 + 기록 남기기' }
    ];
    /* 통증이 있으면 '내일 루틴' 첫 줄도 몸 상태 확인부터 — 조금 아프면 바로 쉬기 */
    if (painToday.length) {
      week[0] = {
        day: '다음 훈련',
        focus: painToday[0] + ' 상태 먼저 확인',
        menu: '아프면 바로 쉬기 · 괜찮으면 ' + (drills[0] ? drills[0].name : '기본 스트록')
      };
    }
    /* 급수 플랜의 볼륨이 주 4회 이상이면 네 번째 회차를 전술 연습으로 채웁니다 */
    if (gradeOf(level) && GRADE_TIER[gradeOf(level)] >= 3) {
      week.push({ day: '4회차', focus: '전술', menu: (playbook(discipline, level).discipline) + ' 3구 패턴 반복' });
    }

    var risk = [];
    if (painToday.length) risk.unshift({ level: 'warn', text: PAIN_RULE.stop + ' ' + PAIN_RULE.next });
    if (painToday.length && (intensity || 0) >= 8) risk.push({ level: 'warn', text: '통증이 있는데 강도가 높아요. 오늘은 강도를 6 이하로 낮추는 걸 권장합니다.' });
    if (repeatedPain.length) risk.push({ level: 'warn', text: repeatedPain.join(', ') + ' 통증이 반복되고 있어요. 2주 이상 이어지면 정형외과 상담을 권장합니다.' });
    if (load.zone === 'spike') risk.push({ level: 'warn', text: '최근 7일 부하가 직전 4주 평균의 ' + load.ratio + '배예요. 급증한 주에는 부상 위험이 커지니 다음 주는 볼륨을 유지하세요.' });
    if (streakDays >= 6) risk.push({ level: 'info', text: streakDays + '일 연속 훈련 중이에요. 24시간 휴식을 넣어 주세요.' });
    if (pace.level === 'brake') risk.unshift({ level: 'warn', text: pace.text });
    /* 피로 점프 경고는 맨 앞 경고를 가리지 않게 뒤에 붙입니다(통증·강도 조절이 우선) */
    if (jump.on) risk.push({ level: 'warn', text: jump.reason });
    if (!risk.length) risk.push({ level: 'ok', text: '무리한 신호는 없어요. 지금 리듬을 유지하세요.' });
    /* 2026-12-11 18:00 점검 — '점검' 목록에서도 같은 중단 기준 문장이 두 번 나오던 자리.
     *  (강도 조절 + 통증 줄이 둘 다 같은 문장으로 시작) 첫 줄에만 두고 뒤 줄은 덜어 냅니다. */
    var stopSeen = false;
    risk = risk.map(function (r) {
      var text = String((r && r.text) || '');
      if (text.indexOf(PAIN_RULE.stop) === 0) {
        if (stopSeen) return { level: r.level, text: text.slice(PAIN_RULE.stop.length).replace(/^\s+/, '') };
        stopSeen = true;
      }
      return r;
    });

    var headline;
    if (score >= 80) headline = '아주 좋은 하루예요, ' + nick + '님';
    else if (score >= 60) headline = '잘 채운 하루예요';
    else if (score >= 40) headline = '조금만 더 다듬으면 좋아져요';
    else headline = '오늘은 회복이 먼저예요';

    return {
      score: score,
      headline: headline,
      focus: focus,
      insights: insights,
      weakness: weakSkills,
      /* 2026-12-20 18:00 점검 — 오늘 직접 고른 약점·통증(최근 기록과 구분). 화면이 오늘 코칭 카드를
       * 목록 앞에 세울 때 씁니다. */
      todayWeak: todayWeak.slice(),
      todayPain: painToday.slice(),
      grade: gradeOf(level) || '',
      gradePlan: gp,
      playbook: playbook(discipline, level),
      flow: flow,
      gameMode: scoreMode,
      load: load,
      drills: {
        drills: drills,
        note: [drillSwap.note || '', plantarSwap.note || '', jumpSwap.note || '', restSwap.note || ''].filter(Boolean).join(' '),
        swapped: (drillSwap.swapped || []).concat(plantarSwap.swapped || [], jumpSwap.swapped || []).slice(),
        jumpSwapped: (jumpSwap.swapped || []).slice(),
        areas: painList.slice(),
        /* bm-v1.135.0 — 'pain'(다리를 쓰지 않는 상체·스트레칭·회복) · 'rest'(회복 우선) · ''(평소) */
        mode: drillSwap.mode || restSwap.mode || ''
      },
      care: care,
      prevent: prevent,
      guard: guard,
      pronation: pronation,
      shoulderBrake: shoulderBrake,
      smashPoint: smashPoint,
      /* bm-v1.156.0 — 몸통 코어·허리 보호 · 스플릿 스텝 반대발 밀기 */
      trunk: trunk,
      pushOff: pushOff,
      /* bm-v1.171.0 — 점프 착지 발 각도·아킬레스건 보호 */
      landing: landing,
      /* bm-v1.162.0 — 리시브 첫발 0.18초 · 어깨 안쪽 회전·감속 프로그램 */
      serveReturn: serveReturn,
      /* 2026-12-11 18:00 — 다리 통증 날 하체 드릴 쉼 (카드 대신 한 장으로 안내) */
      pause: pause,
      gird: gird,
      /* bm-v1.169.0 — 같은 자세, 다른 타구(기만) 읽기·쓰기 */
      deception: deception,
      /* bm-v1.175.0 — 백핸드 하이클리어 어깨 회전·짧은 끊어치기 */
      backhand: backhand,
      /* bm-v1.180.0 — 스플릿 스텝 타이밍·첫 발 출발 */
      splitStep: splitStep,
      /* bm-v1.184.0 — 전위 런지 착지·무릎/발목 부상 예방 (런지 감속) */
      lunge: lunge,
      /* bm-v1.194.0 — 랠리-휴식 1:2 인터벌 페이스 (컨디션·훈련 강도별 회복 비율) */
      interval: interval,
      /* bm-v1.197.0 — 복귀 위치·로테이션(단식 중앙 복귀 / 복식 전후↔좌우) · 네트 헤어핀·그립 전환 */
      recoveryRotation: rotation,
      netGrip: netGrip,
      /* bm-v1.200.0 — 드라이브·백핸드 전환 · 백핸드 엘보·어깨 보호 */
      driveBackhand: driveBackhand,
      backhandElbow: backhandElbow,
      /* bm-v1.203.0 — 서브·3구 주도권 · 발목 염좌 예방·균형 훈련 */
      serveThirdShot: serveThirdShot,
      ankleBalance: ankleBalance,
      /* bm-v1.205.0 — 드롭·클리어 동일 폼 위장 · 무릎 슬개건 착지 부하 관리 */
      dropClearDisguise: dropClearDisguise,
      kneePatellar: kneePatellar,
      /* bm-v1.210.0 — 스매시 수비·블로킹 & 리프트 · 고관절·내전근 런지 보호 */
      smashDefense: smashDefense,
      hipGroinAdductor: hipGroinAdductor,
      /* bm-v1.215.0 — 햄스트링 보호·노르딕 편심 · 서브 리시브·4구 압박 & 전환점 */
      hamstringNordic: hamstringNordic,
      serveReturnPress: serveReturnPress,
      elbowLateral: elbowLateral,
      netPlayTransition: netPlayTransition,
      /* bm-v1.225.0 — 손목·TFCC·척측 통증 보호 · 드롭샷·리버스 슬라이스 감각 & 준비 자세 통일 */
      wristTfcc: wristTfcc,
      dropShotDisguise: dropShotDisguise,
      /* bm-v1.228.0 — 발바닥·족저근막 보호·발 아치·내재근 강화 · 복식 로테이션·공수 전환 & 전·후위 포지셔닝 */
      plantarFascia: plantarFascia,
      doublesRotation: doublesRotation,
      /* bm-v1.230.0 — 허리·요추 과부하 보호·코어 안정화 & 회전 지구력 · 상대 시선·타구음 예측 & 반응 속도 */
      lumbarCore: lumbarCore,
      gazeAnticipation: gazeAnticipation,
      cool: cool,
      jump: jump,
      hydration: hydration,
      between: between,
      ankle: ankle,
      mental: mental,
      balance: balance,
      rhythm: rhythm,
      loadGuide: loadGuide,
      offcourt: offcourtRoutine(discipline),
      sense: senseRoutine(discipline, level, weakSkills),
      match: matchDay(discipline),
      pace: pace,
      week: week,
      risk: risk,
      /* 시트에 그대로 넣을 수 있는 형태 */
      sheetPatch: { '추천드릴': JSON.stringify({ drills: drills }), '맞춤처방': JSON.stringify(care) }
    };
  }

  /* 코치 화면용: 선수 한 명 요약 */
  function summarize(records, level) {
    var list = U.sortBy(records || [], function (r) { return r.date || ''; }, true);
    var window30 = recentWindow(list, 30);
    var ws = winStats(window30.filter(function (r) { return r.score; }).slice(0, 8));
    var weak = tally(window30, 'weakness');
    var pain = tally(window30, 'pain');
    var conds = window30.filter(function (r) { return r.cond != null; });
    return {
      sessions: window30.length,
      winRate: ws.rate,
      wins: ws.wins, losses: ws.losses,
      topWeakness: weak.slice(0, 2).map(function (w) { return w.name; }),
      pain: pain.slice(0, 3).map(function (p) { return p.name + '(' + p.n + ')'; }),
      avgCond: conds.length ? Math.round((U.sum(conds, function (r) { return r.cond; }) / conds.length) * 10) / 10 : null,
      minutes: U.sum(window30, function (r) { return r.minutes || 0; }),
      level: level
    };
  }

  BM.ai = {
    analyze: analyze, summarize: summarize,
    DRILLS: DRILLS, REHAB: INJURY, INJURY: INJURY, PRO_DRIVE: PRO_DRIVE,
    GRADE_PLANS: GRADE_PLANS, TACTICS: TACTICS, WARMUP: WARMUP,
    GRADES: GRADES, gradeOf: gradeOf, tierOf: tierOf, setsFor: setsFor,
    gradePlan: gradePlan, playbook: playbook,
    gameFlow: gameFlow, loadIndex: loadIndex, scoreModeOf: scoreModeOf,
    preventionWarmup: preventionWarmup, disciplineLoadGuide: disciplineLoadGuide,
    coolDown: coolDown, CALF: CALF, CALF_STATS: CALF_STATS,
    jointGuard: jointGuard, guardChain: guardChain, CHAIN: CHAIN,
    pronationGuide: pronationGuide, PRONATION: PRONATION, PRONATION_DRILLS: PRONATION_DRILLS,
    fatigueJump: fatigueJump, FATIGUE_JUMP: FATIGUE_JUMP, jumpSafeDrills: jumpSafeDrills,
    hydrationGuide: hydrationGuide, HYDRATION: HYDRATION, HYDRATION_STATS: HYDRATION_STATS,
    betweenMatches: betweenMatches, BETWEEN: BETWEEN, BETWEEN_STATS: BETWEEN_STATS,
    ankleGuide: ankleGuide, ANKLE: ANKLE, ANKLE_STATS: ANKLE_STATS,
    mentalFatigue: mentalFatigue, MENTAL: MENTAL, MENTAL_STATS: MENTAL_STATS,
    shoulderBrakeGuide: shoulderBrakeGuide, SHOULDER_LOAD: SHOULDER_LOAD, SHOULDER_LOAD_STATS: SHOULDER_LOAD_STATS,
    smashPointGuide: smashPointGuide, SMASH_POINT: SMASH_POINT, SMASH_POINT_STATS: SMASH_POINT_STATS,
    /* bm-v1.156.0 — 몸통 코어 안정화·허리 과신전 보호 · 스플릿 스텝 0.3초 반대발 밀기 */
    trunkGuide: trunkGuide, TRUNK_CORE: TRUNK_CORE, TRUNK_CORE_STATS: TRUNK_CORE_STATS,
    pushOffGuide: pushOffGuide, PUSH_OFF: PUSH_OFF, PUSH_OFF_STATS: PUSH_OFF_STATS, pushTierOf: pushTierOf,
    /* bm-v1.171.0 — 점프 착지 발 각도·아킬레스건 보호 */
    landingGuide: landingGuide, LANDING_ACHILLES: LANDING_ACHILLES,
    LANDING_ACHILLES_STATS: LANDING_ACHILLES_STATS, landingTierOf: landingTierOf,
    /* bm-v1.162.0 — 리시브 첫발 0.18초 · 어깨 안쪽 회전(GIRD)·감속(FR240) 프로그램 */
    serveReturnGuide: serveReturnGuide, SERVE_RETURN: SERVE_RETURN, SERVE_RETURN_STATS: SERVE_RETURN_STATS,
    serveTierOf: serveTierOf,
    girdDecelGuide: girdDecelGuide, GIRD_DECEL: GIRD_DECEL, GIRD_DECEL_STATS: GIRD_DECEL_STATS,
    /* bm-v1.169.0 — 같은 자세, 다른 타구(기만) 읽기·쓰기 */
    deceptionGuide: deceptionGuide, DECEPTION: DECEPTION,
    DECEPTION_STATS: DECEPTION_STATS, deceptionTierOf: deceptionTierOf,
    /* bm-v1.175.0 — 백핸드 하이클리어 어깨 회전·짧은 끊어치기 */
    backhandGuide: backhandGuide, BACKHAND_CLEAR: BACKHAND_CLEAR,
    BACKHAND_CLEAR_STATS: BACKHAND_CLEAR_STATS, backhandTierOf: backhandTierOf,
    /* bm-v1.180.0 — 스플릿 스텝 타이밍·첫 발 출발 (스플릿 스텝 AI 카드) */
    splitStepGuide: splitStepGuide, SPLIT_STEP_STATS: SPLIT_STEP_STATS, splitStepTierOf: splitStepTierOf,
    /* bm-v1.184.0 — 전위 런지 착지·무릎·발목 부상 예방 (런지 감속 AI 카드) */
    lungeGuide: lungeGuide, LUNGE_BRAKE: LUNGE_BRAKE, LUNGE_BRAKE_STATS: LUNGE_BRAKE_STATS,
    lungeTierOf: lungeTierOf,
    /* bm-v1.194.0 — 랠리-휴식 1:2 인터벌 페이스 (컨디션·강도별 회복 비율 AI 카드) */
    intervalGuide: intervalGuide, INTERVAL_PACE: INTERVAL_PACE, INTERVAL_PACE_STATS: INTERVAL_PACE_STATS,
    intervalTierOf: intervalTierOf,
    /* bm-v1.197.0 — 복귀 위치·로테이션(단식 중앙 복귀 / 복식 전후↔좌우) · 네트 헤어핀·그립 전환 */
    recoveryRotationGuide: recoveryRotationGuide, RECOVERY_ROTATION: RECOVERY_ROTATION,
    RECOVERY_ROTATION_STATS: RECOVERY_ROTATION_STATS, rotationTierOf: rotationTierOf,
    netGripGuide: netGripGuide, NET_GRIP: NET_GRIP, NET_GRIP_STATS: NET_GRIP_STATS,
    netGripTierOf: netGripTierOf,
    /* bm-v1.200.0 — 드라이브·백핸드 전환 · 백핸드 엘보·어깨 보호 */
    driveBackhandGuide: driveBackhandGuide, DRIVE_BACKHAND: DRIVE_BACKHAND,
    DRIVE_BACKHAND_STATS: DRIVE_BACKHAND_STATS, driveTierOf: driveTierOf,
    backhandElbowGuide: backhandElbowGuide, BACKHAND_ELBOW: BACKHAND_ELBOW,
    BACKHAND_ELBOW_STATS: BACKHAND_ELBOW_STATS,
    /* bm-v1.203.0 — 서브·3구 주도권 · 발목 염좌 예방·균형 훈련 */
    serveThirdShotGuide: serveThirdShotGuide, SERVE_THIRD_SHOT: SERVE_THIRD_SHOT,
    SERVE_THIRD_SHOT_STATS: SERVE_THIRD_SHOT_STATS, serveThirdTierOf: serveThirdTierOf,
    serveThirdModeOf: serveThirdModeOf,
    ankleBalanceGuide: ankleBalanceGuide, ANKLE_BALANCE: ANKLE_BALANCE,
    ANKLE_BALANCE_STATS: ANKLE_BALANCE_STATS,
    /* bm-v1.205.0 — 드롭·클리어 동일 폼 위장 · 무릎 슬개건 착지 부하 관리 */
    dropClearDisguiseGuide: dropClearDisguiseGuide, DROP_CLEAR_DISGUISE: DROP_CLEAR_DISGUISE,
    DROP_CLEAR_DISGUISE_STATS: DROP_CLEAR_DISGUISE_STATS, dropClearTierOf: dropClearTierOf,
    dropClearModeOf: dropClearModeOf,
    kneePatellarGuide: kneePatellarGuide, KNEE_PATELLAR: KNEE_PATELLAR,
    KNEE_PATELLAR_STATS: KNEE_PATELLAR_STATS,
    /* bm-v1.210.0 — 스매시 수비·블로킹 & 리프트 · 고관절·내전근 런지 보호 */
    smashDefenseGuide: smashDefenseGuide, SMASH_DEFENSE: SMASH_DEFENSE,
    SMASH_DEFENSE_STATS: SMASH_DEFENSE_STATS, smashDefenseTierOf: smashDefenseTierOf,
    smashDefenseModeOf: smashDefenseModeOf,
    hipGroinAdductorGuide: hipGroinAdductorGuide, HIP_GROIN_ADDUCTOR: HIP_GROIN_ADDUCTOR,
    HIP_GROIN_ADDUCTOR_STATS: HIP_GROIN_ADDUCTOR_STATS,
    /* bm-v1.215.0 — 햄스트링 보호·노르딕 편심 · 서브 리시브·4구 압박 & 전환점 */
    hamstringNordicGuide: hamstringNordicGuide, HAMSTRING_NORDIC: HAMSTRING_NORDIC,
    HAMSTRING_NORDIC_STATS: HAMSTRING_NORDIC_STATS, hamstringNordicTierOf: hamstringNordicTierOf,
    serveReturnPressGuide: serveReturnPressGuide, SERVE_RETURN_PRESS: SERVE_RETURN_PRESS,
    SERVE_RETURN_PRESS_STATS: SERVE_RETURN_PRESS_STATS, serveReturnPressTierOf: serveReturnPressTierOf,
    serveReturnPressModeOf: serveReturnPressModeOf,
    /* bm-v1.219.0 — 팔꿈치 외측 보호·테니스 엘보 & 전완 신장성 강화 · 네트 헤어핀·리프트 전환 & 전위 압박 */
    elbowLateralGuide: elbowLateralGuide, ELBOW_LATERAL_LOAD: ELBOW_LATERAL_LOAD,
    ELBOW_LATERAL_LOAD_STATS: ELBOW_LATERAL_LOAD_STATS, elbowLateralTierOf: elbowLateralTierOf,
    netPlayTransitionGuide: netPlayTransitionGuide, NET_PLAY_TRANSITION: NET_PLAY_TRANSITION,
    NET_PLAY_TRANSITION_STATS: NET_PLAY_TRANSITION_STATS, netPlayTransitionTierOf: netPlayTransitionTierOf,
    netPlayTransitionModeOf: netPlayTransitionModeOf,
    /* bm-v1.225.0 — 손목·TFCC·척측 통증 보호 · 드롭샷·리버스 슬라이스 감각 & 준비 자세 통일 */
    wristTfccGuide: wristTfccGuide, WRIST_TFCC_LOAD: WRIST_TFCC_LOAD,
    WRIST_TFCC_LOAD_STATS: WRIST_TFCC_LOAD_STATS, wristTfccTierOf: wristTfccTierOf,
    dropShotDisguiseGuide: dropShotDisguiseGuide, DROP_SHOT_DISGUISE: DROP_SHOT_DISGUISE,
    DROP_SHOT_DISGUISE_STATS: DROP_SHOT_DISGUISE_STATS, dropShotTierOf: dropShotTierOf,
    dropShotModeOf: dropShotModeOf,
    /* bm-v1.228.0 — 발바닥·족저근막 보호·발 아치·내재근 강화 · 복식 로테이션·공수 전환 & 전·후위 포지셔닝 */
    plantarFasciaGuide: plantarFasciaGuide, PLANTAR_FASCIA_LOAD: PLANTAR_FASCIA_LOAD,
    PLANTAR_FASCIA_LOAD_STATS: PLANTAR_FASCIA_LOAD_STATS, plantarFasciaTierOf: plantarFasciaTierOf,
    doublesRotationGuide: doublesRotationGuide, DOUBLES_ROTATION_SHIFT: DOUBLES_ROTATION_SHIFT,
    DOUBLES_ROTATION_SHIFT_STATS: DOUBLES_ROTATION_SHIFT_STATS, doublesRotationTierOf: doublesRotationTierOf,
    doublesRotationModeOf: doublesRotationModeOf,
    /* bm-v1.230.0 — 허리·요추 과부하 보호·코어 안정화 & 회전 지구력 · 상대 시선·타구음 예측 & 반응 속도 */
    lumbarCoreGuide: lumbarCoreGuide, LUMBAR_CORE_LOAD: LUMBAR_CORE_LOAD,
    LUMBAR_CORE_LOAD_STATS: LUMBAR_CORE_LOAD_STATS, lumbarCoreTierOf: lumbarCoreTierOf,
    gazeAnticipationGuide: gazeAnticipationGuide, GAZE_ANTICIPATION: GAZE_ANTICIPATION,
    GAZE_ANTICIPATION_STATS: GAZE_ANTICIPATION_STATS, gazeAnticipationTierOf: gazeAnticipationTierOf,
    SHOULDER_RISK: SHOULDER_RISK, LOWER_RISK: LOWER_RISK,
    SHOULDER_BRAKE: SHOULDER_BRAKE, KNEE_BRAKE: KNEE_BRAKE, brakeTierOf: brakeTierOf,
    proBalance: proBalance, loadRhythm: loadRhythm, PRO_BAL: PRO_BAL, RHYTHM: RHYTHM,
    offcourtRoutine: offcourtRoutine, OFFCOURT: OFFCOURT,
    senseRoutine: senseRoutine, SENSE: SENSE, senseFocus: senseFocus,
    matchDay: matchDay, MATCH_DAY: MATCH_DAY,
    paceGuide: paceGuide, SELF_PACE: SELF_PACE, PAIN_RULE: PAIN_RULE,
    painSafeDrills: painSafeDrills, PAIN_SAFE_DRILLS: PAIN_SAFE_DRILLS, PAIN_LOAD_WORDS: PAIN_LOAD_WORDS,
    plantarGuardActive: plantarGuardActive, plantarGuardDrills: plantarGuardDrills, plantarCareConflict: plantarCareConflict,
    PLANTAR_GUARD_LOAD: PLANTAR_GUARD_LOAD, PLANTAR_SAFE_DRILLS: PLANTAR_SAFE_DRILLS, PLANTAR_SAFE_WARMUP: PLANTAR_SAFE_WARMUP,
    disciplineKey: disciplineKey, PREVENT: PREVENT, LOAD_GUIDE: LOAD_GUIDE,
    /* 논문 기준값 — 화면 문구와 같은 숫자 */
    SPLIT_STEP: SPLIT_STEP, DOUBLES_SERVE: DOUBLES_SERVE, DOUBLES_RECEIVE: DOUBLES_RECEIVE,
    GAME_PHASE: GAME_PHASE, ARM_RISK: ARM_RISK
  };
})(typeof globalThis !== 'undefined' ? globalThis : this);
