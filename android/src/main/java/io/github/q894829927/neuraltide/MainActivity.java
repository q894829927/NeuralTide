package io.github.q894829927.neuraltide;

import android.app.Activity;
import android.os.Build;
import android.os.Bundle;
import android.view.KeyEvent;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import android.widget.TextView;
import android.window.OnBackInvokedDispatcher;

import androidx.core.graphics.Insets;
import androidx.core.view.ViewCompat;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsCompat;
import androidx.core.view.WindowInsetsControllerCompat;
import androidx.webkit.WebViewAssetLoader;
import androidx.webkit.WebViewCompat;
import androidx.webkit.WebViewFeature;

import java.util.Collections;

public final class MainActivity extends Activity {
    private static final String ORIGIN = "https://" + WebViewAssetLoader.DEFAULT_DOMAIN;
    private static final String HOME = ORIGIN + "/assets/index.html";
    private final LanClient lan = new LanClient();
    WebView game;
    private boolean fullscreen;

    @Override protected void onCreate(Bundle state) {
        super.onCreate(state);
        if (!WebViewFeature.isFeatureSupported(WebViewFeature.WEB_MESSAGE_LISTENER)) {
            TextView notice = new TextView(this);
            notice.setGravity(android.view.Gravity.CENTER);
            notice.setText("请更新 Android 系统 WebView 或 Chrome 后再打开游戏。");
            setContentView(notice);
            return;
        }

        WindowCompat.setDecorFitsSystemWindows(getWindow(), false);
        FrameLayout screen = new FrameLayout(this);
        screen.setBackgroundColor(getColor(R.color.background));
        ViewCompat.setOnApplyWindowInsetsListener(screen, (v, insets) -> {
            Insets edge = insets.getInsets(WindowInsetsCompat.Type.systemBars()
                    | WindowInsetsCompat.Type.displayCutout() | WindowInsetsCompat.Type.ime());
            v.setPadding(edge.left, edge.top, edge.right, edge.bottom);
            return WindowInsetsCompat.CONSUMED;
        });
        game = new WebView(this);
        game.setBackgroundColor(getColor(R.color.background));
        screen.addView(game);
        setContentView(screen);

        WebSettings settings = game.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(false);
        settings.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        WebViewAssetLoader assets = new WebViewAssetLoader.Builder()
                .addPathHandler("/assets/", new WebViewAssetLoader.AssetsPathHandler(this)).build();
        game.setWebViewClient(new WebViewClient() {
            @Override public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest req) {
                WebResourceResponse result = assets.shouldInterceptRequest(req.getUrl());
                // APK 内没有的文件不回退到互联网。
                return result != null ? result : new WebResourceResponse("text/plain", "UTF-8", null);
            }
            @Override public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest req) {
                return !HOME.equals(req.getUrl().toString());
            }
        });
        WebViewCompat.addWebMessageListener(game, "neuralTideAndroid", Collections.singleton(ORIGIN),
                (view, message, origin, mainFrame, reply) -> {
                    if (!mainFrame) return;
                    String data = message.getData();
                    if ("fullscreen".equals(data)) toggleFullscreen();
                    else lan.receive(data, reply);
                });
        if (Build.VERSION.SDK_INT >= 33) {
            getOnBackInvokedDispatcher().registerOnBackInvokedCallback(
                    OnBackInvokedDispatcher.PRIORITY_DEFAULT, this::back);
        }
        game.loadUrl(HOME);
    }

    private void toggleFullscreen() {
        WindowInsetsControllerCompat bars = WindowCompat.getInsetsController(getWindow(), game);
        bars.setSystemBarsBehavior(WindowInsetsControllerCompat.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
        fullscreen = !fullscreen;
        if (fullscreen) bars.hide(WindowInsetsCompat.Type.systemBars());
        else bars.show(WindowInsetsCompat.Type.systemBars());
    }

    private void back() {
        // 复用游戏内 Esc，保留弹窗的取消确认和不可关闭规则。
        game.evaluateJavascript("!!document.querySelector('.start-buttons') && !document.querySelector('dialog[open]')",
                title -> {
                    if ("true".equals(title)) moveTaskToBack(true);
                    else {
                        game.dispatchKeyEvent(new KeyEvent(KeyEvent.ACTION_DOWN, KeyEvent.KEYCODE_ESCAPE));
                        game.dispatchKeyEvent(new KeyEvent(KeyEvent.ACTION_UP, KeyEvent.KEYCODE_ESCAPE));
                    }
                });
    }

    @Override public void onBackPressed() {
        if (game == null) super.onBackPressed();
        else back();
    }

    @Override protected void onPause() {
        if (game != null) game.onPause();
        super.onPause();
    }

    @Override protected void onResume() {
        super.onResume();
        if (game != null) game.onResume();
    }

    @Override protected void onDestroy() {
        lan.disconnect();
        if (game != null) {
            ((FrameLayout) game.getParent()).removeView(game);
            game.destroy();
        }
        super.onDestroy();
    }
}
