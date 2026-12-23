# 📱 셔틀릭스 배경화면 APK — v2.2 `2.2.0` (versionCode 202 · 2026-12-22 · 3D 초근접 셰이딩 · 106품목)

> **통합 빌드 vc216 (2026-12-23) 동기화** — 승우 님 지시("그리고 합치는것까지 오늘 완료해")에 따라
> 별도 배경화면 앱(`com.shuttlix.wallpaper`)이 **셔틀릭스 통합 앱**(`io.github.csw42060713_byte.badminton` ·
> `versionCode 216` · `versionName 1.219.0` · `BUILD "v2.2.0-unified (216)"`) 하나로 합쳐졌습니다.
> 이 폴더의 Java 소스 14파일(`TapGate.java` 신규 포함)과 PC 시험 10파일(`TestTapGate` · `TestSwipeLag` ·
> `TestBreakImpact` · `BenchRender` · `RenderBreakImpact` 신규)을 통합 빌드와 1:1로 맞췄습니다.
>   · 딥링크 덕분에 통합 앱(웹)은 이제 `shuttlix://wallpaper` · `shuttlix://settings` · `scheme=shuttlix` 를 씁니다(옛 `shuttlixwp`·`com.shuttlix.wallpaper` 는 보조 길).
>   · 스와이프 차단(`TapGate`: ACTION_UP · 350ms 미만 · touchSlop 이내 · 250ms 스와이프 가드) · 스와이프 시 배경 재베이크 0회(`RacketScene.bgBakeCount`) · 하드웨어 캔버스 + 자동 소프트웨어 폴백 · 기본은 '톡 눌렀을 때만'(Store.auto 기본 false) · 거트 끊김 임팩트.
>   · PC 시험(로컬 JDK 17): **TestTapGate 39/39 · TestStringLife 72/72 · TestWallpaperConfig 1,233/1,233 · TestWallpaperMotion 47/47 · TestSwipeLag 11/11 · TestBreakImpact 18/18 · TestRacketScene 146/146** 통과.
>   · 통합 APK: `downloads/shuttlix-unified-1.219.0-vc216.apk` (5,892,755 B · SHA-256 `cbf5c271d430439a4d2c819a27ed159a1e0fc7067dce0a3e96ae97b367643a7f` · Drive `1WQqBbuqXJgx0qMvyavTSp_GTlhUBXISL`). 아래 v2.2·v2.1 기록은 별도 앱 시절 그대로 보존합니다.

> **v2.2 (2026-12-22)** — 앱 Three.js 3D 쇼룸과의 초근접 비주얼 2차 패스: 셀레스티얼 오팔 발광 구름·골드 왕관, 코발트/번개 중앙 발광·아크 11줄기·보케 스파크 40개, 스며든 포인트 데칼·프레임/스트링/콘/그립 사실감 + **스매시 셔틀콕 연출**(날아옴 → 임팩트 플래시·스트릭 → 고속 이탈, `swingK` 0.22).
>   · 104품목(바디 4 + 파츠 95 + 모션 5) 전부 · `TestWallpaperConfig` 1,190/1,190 · `TestWallpaperMotion` 47/47 · `TestRacketScene` **141/141**(셔틀콕 13 신규) · `TestStringLife` 72/72 · 실기기 표시는 이 환경에 기기가 없어 미확인(v2.1과 같은 소프트웨어 Canvas 경로).
>   · APK: `downloads/shuttlix-wallpaper-v2.2-3d.apk` (**238,607 B** · SHA-256 `14758a495a7d2d439220ccfef2f0012e55cc5f6c838116cc1a40a65e367d5d40` · versionCode 202 / 2.2.0 · 같은 키 서명 → v2.1 위에 덮어 설치) · Drive `1vJ5rxBPJ86ULrQg7Qwze2iwHn9TYDpcJ`

> **v2.1 (2026-12-21)** — 승우 님 "근데 너무달라 · 똑같이 해야해" 피드백으로 v2 의 평평한 2D 스티커 그림을 **앱 Three.js 3D 쇼룸(js/racket3d.js)급**으로 전면 교체했습니다.
>   · 어두운 에메랄드 스튜디오 배경 + 라켓 뒤 민트 헤일로 + 비네트 · 바닥 스포트라이트 풀·가는 민트 링·접지 그림자
>   · 프레임: 외경/내경 베벨 · 원통 하이라이트 · 금속/오팔(프리즘)/무광 카본 트윌 · 스펙큘러 아크 · 3시·9시 포인트 데칼
>   · 그로밋(안쪽 고리) · 19×21 거트 격자 + 광택 코어 · 샤프트 은빛 스펙큘러 · 은색 메탈 콘 · 포인트 링 · 나선/타월/투톤/천공 그립 · 메탈 엔드캡
>   · 스텐실 12종을 앱 3D 텍스처(256px 판)와 같은 좌표·비율로 다시 그려 크림슨·코발트·에메랄드 크레스트가 앱과 똑같은 크기
>   · 정적인 라켓은 **슈퍼샘플 오프스크린 캐시 비트맵**(상한 1.9M px)으로 한 번만 굽고 매 프레임은 비트맵 1장 + 움직이는 것만 → 매 프레임 할당 0
>   · 104품목(바디 4 + 파츠 95 + 모션 5) 전부 · `TestWallpaperConfig` 1,190/1,190 · `TestWallpaperMotion` 47/47 · `TestRacketScene` 128/128 · `TestStringLife` 72/72
>   · APK: `downloads/shuttlix-wallpaper-v2.1-3d.apk` (246,799 B · SHA-256 `a09ed29fdf2b3b0df5c03ef2bfa7b4bd97cf2baeafab0dc08f394d99f1a08e38` · 같은 키 서명 → v2 위에 덮어 설치)
>   · v2.0 `2.0.0` (versionCode 200 · 2026-12-15) 기록은 아래에 그대로 보존합니다.

> **한 줄** — 셔틀릭스 앱 안에 얹혀 있던 라이브 배경화면(v7~v14)을 버리고, **별도 앱 하나**(`com.shuttlix.wallpaper`)로
> 처음부터 다시 만들었습니다. 앱에서 꾸민 라켓이 그대로 뜨고, **정한 시간이 지나면 거트가 실제로 끊어집니다.**
>
> v14 소스와 기록은 [`v14/`](v14/) 에 그대로 남겨 두었습니다(검은 화면 8연속의 기록).

---

## 1. 왜 v7~v14 는 실기기에서 계속 검었나 (정리)

| # | 원인 | v2 의 대응 |
|---|---|---|
| ① | **앱(TWA·WebView)과 같은 패키지**에 얹혀 있었다. versionCode 125·126 이 라이브 앱(183)보다 낮아 **덮어 설치가 막힘** | 패키지 `com.shuttlix.wallpaper` 로 **분리** — 기존 셔틀릭스 앱과 무관하게 설치 |
| ② | 그 2.9MB 빌드의 **R8 난독화·AndroidX·browser-helper·WebView** 를 함께 짊어짐 | **의존성 0개 · WebView 없음 · 난독화 없음**(클래스 5개, 197KB) |
| ③ | 그리기 시작이 `onSurfaceCreated`·`onVisibilityChanged` **콜백에 묶여** 있었다. 콜백이 오지 않으면 예외 없이 **0프레임(검정+로딩)** | `Engine.onCreate` 에서 **콜백을 기다리지 않고** 루프 시작(`kick(0L)`), 실패해도 **무조건 다음 프레임 예약**(`kick(gap)`) |
| ④ | `lockHardwareCanvas` 우선 — 기기·드라이버에 따라 '성공한 것처럼 보이지만 합성되지 않음' | **소프트웨어 `lockCanvas()` 만** 씁니다 |
| ⑤ | 실패가 `catch (Throwable ignored)` 로 덮여 **아무 증거도 남지 않음** | 그 프레임에 **단순 도형·글씨로 원인을 그리고**, 같은 내용을 `files/wallpaper.log` 에 남깁니다(설정 화면 '기록 복사') |
| ⑥ | 표면 크기가 `onSurfaceChanged` 에만 의존 | **3단계** — `onSurfaceChanged` → `holder.getSurfaceFrame()` → `Canvas.getWidth()/getHeight()` |

라이브가 안 되는 폰을 위해 **'정지 사진으로 적용'**(`WallpaperManager.setBitmap`) 우회로도 함께 넣었습니다.

---

## 2. 파일

| 파일 | 하는 일 |
| --- | --- |
| `ShuttlixWallpaperService.java` | 라이브 배경화면. 엔진이 스스로 30fps(동작)/15fps(가만히)/4fps(안 보임)로 그리고, 터치·`onCommand` 로 스매시/돌리기. 실패하면 `safeFrameOn` 으로 원인을 화면에 |
| `RacketScene.java` | **바탕화면과 설정 미리보기가 함께 쓰는 한 장면** — 어두운 스튜디오 배경(비트맵 한 번) + 빛가루 + 라켓 + 오라 + 효과 |
| `RacketPreview.java` | 설정 화면의 미리보기 뷰. 같은 `RacketScene`, 터치하면 바탕화면과 똑같이 움직입니다 |
| `WallpaperArt.java` | v2.1 — 앱 3D 쇼룸급 재질(베벨·스펙큘러·카본 트윌·프리즘) · 정적 라켓 캐시 비트맵(`ensureCache`·`drawStatic`) · **거트 마모·끊김**(`drawStringBed`·`drawBreakOverlay`) · 104품목(바디 4 + 프레임 18 · 거트 16 · 그립 21 · 스텐실 12 · 참 11 · 효과 17 + 모션 5) |
| `WallpaperMotion.java` | 스매시 스윙 · 라켓 돌리기(앱 motionPose) · 임팩트 · 셔틀콕 |
| `WallpaperConfig.java` | 앱(웹)이 넘긴 JSON → 색·바디 규격. **안드로이드 API 0개**(PC 시험 가능) |
| `StringLife.java` | **거트 수명 시계** — `wear` 0→1 · `broken` · `remainingMs` · `renew`. 순수 자바 |
| `Store.java` | 설정 한 칸(SharedPreferences): `cfg` · `life` · `tap` · `auto` (동기 `commit()`) |
| `SettingsActivity.java` | 설정 화면 — 미리보기 · 홈 화면에 적용 · 정지 사진 · **거트 수명 프리셋**(30일/7일/1일/1시간/10분/30초) · '지금 끊어진 모습 보기' · '새 거트로 교체' · **라켓 코드 붙여넣기** · 기록 |
| `SetupActivity.java` | `shuttlixwp://wallpaper?c=…` 를 받아 저장하고 OS 배경화면 선택창 → 안 되는 기기는 설정 화면 |
| `StillWallpaper.java` | 정지 사진 우회로 |
| `WpLog.java` | 엔진이 겪은 일을 파일에(최근 200줄) — 검은 화면에도 원인이 남습니다 |
| `App.java` | 기록 폴더 연결 |
| `AndroidManifest.xml` | 서비스(`BIND_WALLPAPER` · `android.service.wallpaper` meta-data) · 설정 액티비티(런처) · 셋업 액티비티(`shuttlixwp`) · `<queries>` 3종 · `SET_WALLPAPER` |
| `res/xml/shuttlix_wallpaper.xml` | 배경화면 정보 + `settingsActivity` + **진짜 PNG 썸네일**(실기기와 같은 코드로 구움) |
| `test/TestStringLife.java` | 거트 수명 단독 시험 **72/72** |
| `test/TestWallpaperConfig.java` | 설정·팔레트·목록 전수 시험 **1,190/1,190** (v2 `com.shuttlix.wallpaper` 패키지용) |
| `test/TestWallpaperMotion.java` | 동작(스매시·돌리기·임팩트·셔틀콕) 시험 **47/47** |
| `test/TestRacketScene.java` | v2.1 장면 렌더 시험 **146/146** — 106품목 전부 그려짐 · 끊김 임팩트 |
| `test/TestTapGate.java` | vc216 스와이프 차단·탭 전용 필터 시험 **39/39** |
| `test/TestSwipeLag.java` | vc216 스와이프 시 배경 재베이크 0회·패럴랙스 유지 시험 **11/11** |
| `test/TestBreakImpact.java` | 거트 끊김 임팩트·끊긴 뒤 가시성 시험 **18/18** |
| `test/BenchRender.java` | 스와이프 포함 프레임 시간 측정 |
| `test/RenderBreakImpact.java` | 끊김 임팩트 그림 시트 굽기 |
| `test/RenderLooks.java` | 앱 쇼룸 비교용 룩 8종(540×960) PNG 로 굽기 |
| `test/RenderStrings.java` | 안드로이드 없이 **실제 그림**을 PNG 로(새 거트 · 마모 · 끊김 · 확대) |
| `test/RenderThumb.java` | 썸네일(360×780)을 같은 코드로 굽기 |
| `test/shim/android/graphics/` | PC 시험용 AWT 대역(Canvas · Paint · Path · Bitmap · Rect …) |

---

## 3. 빌드

`work/android-build/wp-v2` (Gradle 8.11.1 · AGP 8.9.1 · compileSdk 36 · minSdk 21 · targetSdk 33 · `minifyEnabled false`)

```
export JAVA_HOME=/workspace/work/jdk/jdk-17.0.21.1+2
export GRADLE_USER_HOME=/workspace/work/android-build/gradle-home
./gradlew :app:assembleRelease
zipalign -p 4 app-release-unsigned.apk aligned.apk
apksigner sign --ks /workspace/work/keystore/shuttlix-upload.keystore \
  --ks-pass pass:… --key-pass pass:… --ks-key-alias shuttlix \
  --out shuttlix-wallpaper-v2-clean.apk aligned.apk
```

산출물(v2.1): `downloads/shuttlix-wallpaper-v2.1-3d.apk` · **246,799바이트** · versionCode **201** / versionName **2.1.0** · SHA-256 `a09ed29fdf2b3b0df5c03ef2bfa7b4bd97cf2baeafab0dc08f394d99f1a08e38`
서명 `CN=Shuttlix` 지문 `EB:05:FE:F5:CC:…:0F:D0` (v2 와 같은 키 → 덮어 설치 가능)
Drive: 파일 ID `11qQGfOpU2XDZrHxv-xnFyUHjYwRzxshh` · https://drive.google.com/file/d/11qQGfOpU2XDZrHxv-xnFyUHjYwRzxshh/view
(v2.0 산출물: `downloads/shuttlix-wallpaper-v2-clean.apk` · 197,647바이트 · versionCode 200 / 2.0.0)

## 4. 검증

```
# 순수 자바 시험(안드로이드 불필요)
javac -encoding UTF-8 -d out StringLife.java test/TestStringLife.java && java -cp out TestStringLife
#   → TestStringLife: 72 / 72 통과

# 그림 시트 → downloads/wp-v21/final/
javac -encoding UTF-8 -d out test/shim/android/graphics/*.java \
      WallpaperConfig.java WallpaperArt.java WallpaperMotion.java StringLife.java \
      RacketScene.java WpLog.java test/RenderStrings.java test/RenderLooks.java
java -Djava.awt.headless=true -cp out RenderStrings downloads/wp-v21/final
java -Djava.awt.headless=true -cp out RenderLooks downloads/wp-v21/final

# 단독 시험 (104품목 포함)
java -cp out TestStringLife        # 72/72
java -cp out TestWallpaperConfig   # 1,190/1,190
java -cp out TestWallpaperMotion   # 47/47
java -Djava.awt.headless=true -cp out TestRacketScene   # 128/128
```

APK 안을 직접 확인:

```
apksigner verify --print-certs out.apk
aapt2 dump badging out.apk | head -4            # versionCode 200 / 2.0.0
aapt2 dump xmltree --file AndroidManifest.xml out.apk | grep -E "service|activity|shuttlixwp|BIND_WALLPAPER"
# classes.dex 안 클래스 이름이 그대로(난독화 0)인지: python 으로 dex 문자열 확인
```

## 5. 웹앱과의 약속

`js/wallpaper.js` 가 넘기는 JSON 키는 v14 와 같습니다(`WallpaperConfig.parse`).

```
body · name · frame · frameColor · string · stringColor · grip · gripColor · gripColor2 ·
stencil · stencilColor · charm · charmColor · effect · effectColor · tapAction · motion · initial
```

주소(딥링크)

```
intent://wallpaper?c=<JSON>&tap=smash|spin|both[&choose=1]
  #Intent;scheme=shuttlixwp;package=com.shuttlix.wallpaper;S.browser_fallback_url=<지금 화면>?wp=needapp;end
shuttlixwp://wallpaper?c=…            ← 스킴(두 번째 길)
shuttlixwp://settings                 ← 설정 화면
```

설정 화면에는 **'라켓 코드 붙여넣기 → 적용'** 도 있어서, 딥링크가 막히는 브라우저에서도
웹앱의 「라켓 코드 복사」만 누르면 그 라켓이 그대로 적용됩니다.

## 6. 실기기에서 아직 확인하지 못한 것

작업 환경에 안드로이드 실기기·에뮬레이터가 없어 **설치·적용 화면은 눈으로 확인하지 못했습니다.**
그래서 검게 나오더라도 원인이 사라지지 않도록 ① 화면에 원인을 그리는 `safeFrameOn`,
② `files/wallpaper.log` + 설정 화면 '기록 복사', ③ 라이브가 안 되는 폰용 '정지 사진으로 적용'을 함께 넣었습니다.
확인 순서: 앱 실행 → (설정 화면이 보이는지) → '홈 화면에 적용' → OS 선택창 미리보기 → 홈 화면.

## 7. 이전 v7~v14 보존 이력

- `bm-v1.133.0` ~ `APK v13` (`versionCode 125`, `WallpaperRenderGuard.java` 검은 화면 원인 진단) 및 `v14` 소스는 `android-wallpaper/v14/`에 보존되어 있습니다.

