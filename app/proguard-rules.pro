# Keep WebView JS bridge methods intact
-keepclassmembers class com.xingguang.grade5.MainActivity$NativeOcrBridge {
    @android.webkit.JavascriptInterface <methods>;
}
