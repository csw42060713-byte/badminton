# 셔틀릭스 바탕화면 APK — R8 보호 규칙 (bm-v1.143.0 / APK v11)
#
# APK v10 의 mapping.txt·usage.txt 를 확인한 결과 제거되거나 이름이 바뀐 클래스는 없었습니다
# (R8 이 원인이 아니었습니다). 그래도 라이브 배경화면은 시스템이 리플렉션에 가까운 방식으로
# 서비스·엔진을 붙이므로, 앞으로의 R8 설정 변화로 조용히 사라지지 않도록 못을 박아 둡니다.

-keep class io.github.csw42060713_byte.badminton.ShuttlixWallpaperService { *; }
-keep class io.github.csw42060713_byte.badminton.ShuttlixWallpaperService$* { *; }
-keep class io.github.csw42060713_byte.badminton.WallpaperArt { *; }
-keep class io.github.csw42060713_byte.badminton.WallpaperMotion { *; }
-keep class io.github.csw42060713_byte.badminton.WallpaperMotion$* { *; }
-keep class io.github.csw42060713_byte.badminton.WallpaperConfig { *; }
-keep class io.github.csw42060713_byte.badminton.WallpaperStore { *; }

# WallpaperService.Engine 의 생명주기 콜백은 시스템이 직접 부릅니다 — 이름이 바뀌면 안 됩니다.
-keepclassmembers class * extends android.service.wallpaper.WallpaperService$Engine {
    public void onCreate(android.view.SurfaceHolder);
    public void onDestroy();
    public void onVisibilityChanged(boolean);
    public void onSurfaceCreated(android.view.SurfaceHolder);
    public void onSurfaceChanged(android.view.SurfaceHolder, int, int, int);
    public void onSurfaceRedrawNeeded(android.view.SurfaceHolder);
    public void onSurfaceDestroyed(android.view.SurfaceHolder);
    public void onOffsetsChanged(float, float, float, float, int, int);
    public void onTouchEvent(android.view.MotionEvent);
    public android.os.Bundle onCommand(java.lang.String, int, int, int, android.os.Bundle, boolean);
}
