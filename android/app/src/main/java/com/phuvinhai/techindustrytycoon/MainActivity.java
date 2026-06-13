package com.phuvinhai.techindustrytycoon;

import android.app.AlertDialog;
import android.content.Context;
import android.content.Intent;
import android.graphics.Color;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Environment;
import android.provider.Settings;
import android.text.InputFilter;
import android.text.InputType;
import android.util.Base64;
import android.view.MotionEvent;
import android.view.View;
import android.view.Window;
import android.view.WindowManager;
import android.view.inputmethod.EditorInfo;
import android.view.inputmethod.InputMethodManager;
import android.webkit.JavascriptInterface;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.widget.EditText;
import android.widget.FrameLayout;

import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsCompat;
import androidx.core.view.WindowInsetsControllerCompat;

import com.getcapacitor.BridgeActivity;
import com.getcapacitor.WebViewListener;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.File;
import java.io.FileInputStream;
import java.io.InputStreamReader;
import java.io.Reader;
import java.nio.charset.StandardCharsets;

public class MainActivity extends BridgeActivity {
    private AlertDialog activeInputDialog;
    private long lastWebViewTapTime;
    private static final String MODS_ROOT_NAME = "Tech Industry Tycoon";
    private static final int GAME_WEBVIEW_INITIAL_SCALE = 50;
    private static final long DOUBLE_TAP_TIMEOUT_MS = 300L;
    private static final String GAME_VIEWPORT_SCRIPT =
            "(function(){"
                    + "var content='width=1024, initial-scale=0.5, maximum-scale=0.5, minimum-scale=0.5, user-scalable=no, viewport-fit=cover';"
                    + "var meta=document.querySelector('meta[name=\"viewport\"]');"
                    + "if(!meta){meta=document.createElement('meta');meta.name='viewport';document.head.appendChild(meta);}"
                    + "meta.setAttribute('content',content);"
                    + "document.documentElement.style.background='#000';"
                    + "document.body&&document.body.style.setProperty('background','#000','important');"
                    + "document.documentElement.style.webkitUserSelect='none';"
                    + "document.documentElement.style.userSelect='none';"
                    + "var selection=window.getSelection&&window.getSelection();"
                    + "if(selection){selection.removeAllRanges();}"
                    + "})();";

    @Override
    public void onCreate(Bundle savedInstanceState) {
        requestWindowFeature(Window.FEATURE_NO_TITLE);
        configureWindow();
        bridgeBuilder.addWebViewListener(new WebViewListener() {
            @Override
            public void onPageLoaded(WebView webView) {
                applyGameViewportScale(webView);
                enterImmersiveMode();
            }
        });
        super.onCreate(savedInstanceState);
        configureWebView();
        bridge.getWebView().addJavascriptInterface(new AndroidInputBridge(), "AndroidInputBridge");
        bridge.getWebView().addJavascriptInterface(new AndroidModBridge(), "AndroidModBridge");
        enterImmersiveMode();
    }

    @Override
    public void onResume() {
        super.onResume();
        enterImmersiveMode();
    }

    @Override
    public void onWindowFocusChanged(boolean hasFocus) {
        super.onWindowFocusChanged(hasFocus);
        if (hasFocus) {
            enterImmersiveMode();
        }
    }

    private void configureWindow() {
        Window window = getWindow();
        window.setFlags(WindowManager.LayoutParams.FLAG_FULLSCREEN, WindowManager.LayoutParams.FLAG_FULLSCREEN);
        window.setSoftInputMode(WindowManager.LayoutParams.SOFT_INPUT_ADJUST_NOTHING);
        WindowCompat.setDecorFitsSystemWindows(window, false);
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.LOLLIPOP) {
            window.setStatusBarColor(Color.TRANSPARENT);
            window.setNavigationBarColor(Color.TRANSPARENT);
        }
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) {
            WindowManager.LayoutParams attrs = window.getAttributes();
            attrs.layoutInDisplayCutoutMode = WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES;
            window.setAttributes(attrs);
        }
    }

    private void configureWebView() {
        WebView webView = bridge.getWebView();
        WebSettings settings = webView.getSettings();
        settings.setDomStorageEnabled(true);
        settings.setDatabaseEnabled(true);
        settings.setAllowFileAccess(true);
        settings.setAllowContentAccess(true);
        settings.setAllowFileAccessFromFileURLs(true);
        settings.setAllowUniversalAccessFromFileURLs(true);
        settings.setMediaPlaybackRequiresUserGesture(false);
        settings.setUseWideViewPort(true);
        settings.setLoadWithOverviewMode(true);
        settings.setSupportZoom(false);
        settings.setTextZoom(100);
        settings.setBuiltInZoomControls(false);
        settings.setDisplayZoomControls(false);
        webView.setFocusable(true);
        webView.setFocusableInTouchMode(true);
        webView.requestFocusFromTouch();
        webView.setLongClickable(false);
        webView.setHapticFeedbackEnabled(false);
        webView.setOnLongClickListener(view -> true);
        webView.setOnTouchListener((view, event) -> {
            if (event.getActionMasked() == MotionEvent.ACTION_POINTER_DOWN) {
                clearWebSelection(webView);
                return true;
            }
            if (event.getActionMasked() == MotionEvent.ACTION_DOWN) {
                long now = System.currentTimeMillis();
                if (now - lastWebViewTapTime < DOUBLE_TAP_TIMEOUT_MS) {
                    lastWebViewTapTime = 0L;
                    clearWebSelection(webView);
                    return true;
                }
                lastWebViewTapTime = now;
            }
            return false;
        });
        webView.setInitialScale(GAME_WEBVIEW_INITIAL_SCALE);
        applyGameViewportScale(webView);
    }

    private void applyGameViewportScale(WebView webView) {
        if (webView == null) {
            return;
        }
        webView.setInitialScale(GAME_WEBVIEW_INITIAL_SCALE);
        webView.evaluateJavascript(GAME_VIEWPORT_SCRIPT, null);
    }

    private void clearWebSelection(WebView webView) {
        if (webView == null) {
            return;
        }
        webView.evaluateJavascript(
                "window.getSelection&&window.getSelection().removeAllRanges();document.activeElement&&document.activeElement.blur&&document.activeElement.blur();",
                null
        );
    }

    private void enterImmersiveMode() {
        WindowInsetsControllerCompat controller = WindowCompat.getInsetsController(getWindow(), getWindow().getDecorView());
        if (controller != null) {
            controller.hide(WindowInsetsCompat.Type.systemBars());
            controller.setSystemBarsBehavior(
                    WindowInsetsControllerCompat.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE
            );
        }
        getWindow().getDecorView().setSystemUiVisibility(
                View.SYSTEM_UI_FLAG_FULLSCREEN
                        | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION
                        | View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY
                        | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN
                        | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION
                        | View.SYSTEM_UI_FLAG_LAYOUT_STABLE
        );
    }

    public class AndroidInputBridge {
        @JavascriptInterface
        public void openInput(String inputId, String title, String value, int maxLength, boolean multiline, String inputType) {
            runOnUiThread(() -> showInputDialog(inputId, title, value, maxLength, multiline, inputType));
        }
    }

    public class AndroidModBridge {
        @JavascriptInterface
        public String listMods() {
            JSONObject result = new JSONObject();
            JSONArray mods = new JSONArray();
            File modsRoot = getModsRoot();
            try {
                result.put("root", modsRoot.getAbsolutePath());
                result.put("needsPermission", needsExternalStorageManagerPermission());
                if (needsExternalStorageManagerPermission()) {
                    result.put("mods", mods);
                    return result.toString();
                }
                if (!modsRoot.exists()) {
                    modsRoot.mkdirs();
                }
                File[] folders = modsRoot.listFiles();
                if (folders != null) {
                    for (File folder : folders) {
                        if (!folder.isDirectory()) {
                            continue;
                        }
                        File packageFile = new File(folder, "package.json");
                        if (!packageFile.isFile()) {
                            continue;
                        }
                        try {
                            JSONObject mod = new JSONObject(readUtf8(packageFile));
                            mod.put("folder", folder.getAbsolutePath().replace("\\", "/"));
                            mods.put(mod);
                        } catch (Exception ignored) {
                        }
                    }
                }
                result.put("mods", mods);
            } catch (Exception ignored) {
            }
            return result.toString();
        }

        @JavascriptInterface
        public boolean needsAllFilesAccess() {
            return needsExternalStorageManagerPermission();
        }

        @JavascriptInterface
        public void requestAllFilesAccess() {
            if (!needsExternalStorageManagerPermission()) {
                return;
            }
            runOnUiThread(() -> {
                try {
                    Intent intent = new Intent(
                            Settings.ACTION_MANAGE_APP_ALL_FILES_ACCESS_PERMISSION,
                            Uri.parse("package:" + getPackageName())
                    );
                    startActivity(intent);
                } catch (Exception error) {
                    startActivity(new Intent(Settings.ACTION_MANAGE_ALL_FILES_ACCESS_PERMISSION));
                }
            });
        }

        @JavascriptInterface
        public boolean fileExists(String path) {
            return path != null && new File(path).isFile();
        }

        @JavascriptInterface
        public String toFileUrl(String path) {
            if (path == null) {
                return "";
            }
            String normalized = path.replace("\\", "/");
            if (normalized.startsWith("file://")) {
                return normalized;
            }
            return "file://" + normalized;
        }

        @JavascriptInterface
        public String readTextFile(String path) {
            if (path == null) {
                return "";
            }
            try {
                return readUtf8(new File(path));
            } catch (Exception ignored) {
                return "";
            }
        }

        @JavascriptInterface
        public String readFileAsDataUrl(String path) {
            if (path == null) {
                return "";
            }
            try {
                File file = new File(path);
                byte[] bytes = new byte[(int) file.length()];
                try (FileInputStream input = new FileInputStream(file)) {
                    int offset = 0;
                    int read;
                    while (offset < bytes.length && (read = input.read(bytes, offset, bytes.length - offset)) > 0) {
                        offset += read;
                    }
                }
                return "data:" + guessMimeType(path) + ";base64," + Base64.encodeToString(bytes, Base64.NO_WRAP);
            } catch (Exception ignored) {
                return "";
            }
        }

        @JavascriptInterface
        public void openExternalUrl(String url) {
            if (url == null || url.trim().isEmpty()) {
                return;
            }
            runOnUiThread(() -> {
                try {
                    startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse(url)));
                } catch (Exception ignored) {
                }
            });
        }

        @JavascriptInterface
        public String getModsRootPath() {
            return getModsRoot().getAbsolutePath().replace("\\", "/");
        }
    }

    private void showInputDialog(String inputId, String title, String value, int maxLength, boolean multiline, String inputType) {
        if (activeInputDialog != null && activeInputDialog.isShowing()) {
            return;
        }

        EditText editor = new EditText(this);
        editor.setText(value == null ? "" : value);
        editor.setSingleLine(!multiline);
        editor.setSelectAllOnFocus(true);
        editor.setInputType(resolveInputType(multiline, inputType));
        editor.setImeOptions(multiline ? EditorInfo.IME_ACTION_NONE : EditorInfo.IME_ACTION_DONE);
        editor.setOnEditorActionListener((view, actionId, event) -> {
            if (actionId == EditorInfo.IME_ACTION_DONE) {
                commitNativeInput(inputId, editor);
                return true;
            }
            return false;
        });
        if (multiline) {
            editor.setMinLines(3);
            editor.setMaxLines(5);
        }
        if (maxLength > 0) {
            editor.setFilters(new InputFilter[] { new InputFilter.LengthFilter(maxLength) });
        }

        FrameLayout inputContainer = new FrameLayout(this);
        int horizontalPadding = dp(20);
        int topPadding = dp(6);
        inputContainer.setPadding(horizontalPadding, topPadding, horizontalPadding, 0);
        inputContainer.addView(editor, new FrameLayout.LayoutParams(
                FrameLayout.LayoutParams.MATCH_PARENT,
                FrameLayout.LayoutParams.WRAP_CONTENT
        ));

        activeInputDialog = new AlertDialog.Builder(this)
                .setTitle(title == null || title.isEmpty() ? "Nhập nội dung" : title)
                .setView(inputContainer)
                .setPositiveButton("OK", null)
                .create();
        activeInputDialog.setCancelable(false);
        activeInputDialog.setCanceledOnTouchOutside(false);
        activeInputDialog.setOnDismissListener(dialog -> {
            activeInputDialog = null;
            enterImmersiveMode();
        });
        activeInputDialog.setOnShowListener(dialog -> {
            activeInputDialog.getButton(AlertDialog.BUTTON_POSITIVE).setOnClickListener(v -> {
                commitNativeInput(inputId, editor);
            });

            Window dialogWindow = activeInputDialog.getWindow();
            if (dialogWindow != null) {
                dialogWindow.setSoftInputMode(
                        WindowManager.LayoutParams.SOFT_INPUT_ADJUST_RESIZE
                                | WindowManager.LayoutParams.SOFT_INPUT_STATE_ALWAYS_HIDDEN
                );
            }
        });
        activeInputDialog.show();
    }

    private void commitNativeInput(String inputId, EditText editor) {
        finishNativeInput(inputId, editor.getText().toString());
        if (activeInputDialog != null) {
            activeInputDialog.dismiss();
        }
    }

    private int resolveInputType(boolean multiline, String inputType) {
        if ("number".equals(inputType)) {
            return InputType.TYPE_CLASS_NUMBER | InputType.TYPE_NUMBER_FLAG_DECIMAL | InputType.TYPE_NUMBER_FLAG_SIGNED;
        }
        if ("email".equals(inputType)) {
            return InputType.TYPE_CLASS_TEXT | InputType.TYPE_TEXT_VARIATION_EMAIL_ADDRESS;
        }
        if ("tel".equals(inputType)) {
            return InputType.TYPE_CLASS_PHONE;
        }
        if ("url".equals(inputType)) {
            return InputType.TYPE_CLASS_TEXT | InputType.TYPE_TEXT_VARIATION_URI;
        }
        if ("password".equals(inputType)) {
            return InputType.TYPE_CLASS_TEXT | InputType.TYPE_TEXT_VARIATION_PASSWORD;
        }
        if (multiline) {
            return InputType.TYPE_CLASS_TEXT | InputType.TYPE_TEXT_FLAG_MULTI_LINE | InputType.TYPE_TEXT_FLAG_CAP_SENTENCES;
        }
        return InputType.TYPE_CLASS_TEXT | InputType.TYPE_TEXT_FLAG_CAP_SENTENCES;
    }

    private void finishNativeInput(String inputId, String value) {
        WebView webView = bridge.getWebView();
        String script = "window.AndroidNativeInput&&window.AndroidNativeInput.finish("
                + quoteJs(inputId) + "," + quoteJs(value) + ");";
        webView.evaluateJavascript(script, null);
    }

    private String quoteJs(String value) {
        if (value == null) {
            return "''";
        }
        return "'" + value
                .replace("\\", "\\\\")
                .replace("'", "\\'")
                .replace("\n", "\\n")
                .replace("\r", "\\r")
                .replace("\u2028", "\\u2028")
                .replace("\u2029", "\\u2029") + "'";
    }

    private int dp(int value) {
        return (int) (value * getResources().getDisplayMetrics().density + 0.5f);
    }

    private File getModsRoot() {
        return new File(new File(Environment.getExternalStorageDirectory(), MODS_ROOT_NAME), "mods");
    }

    private boolean needsExternalStorageManagerPermission() {
        return Build.VERSION.SDK_INT >= Build.VERSION_CODES.R && !Environment.isExternalStorageManager();
    }

    private String readUtf8(File file) throws Exception {
        StringBuilder builder = new StringBuilder();
        char[] buffer = new char[4096];
        try (Reader reader = new InputStreamReader(new FileInputStream(file), StandardCharsets.UTF_8)) {
            int read;
            while ((read = reader.read(buffer)) >= 0) {
                builder.append(buffer, 0, read);
            }
        }
        String text = builder.toString();
        return text.startsWith("\uFEFF") ? text.substring(1) : text;
    }

    private String guessMimeType(String path) {
        String lowerPath = path.toLowerCase();
        if (lowerPath.endsWith(".css")) return "text/css";
        if (lowerPath.endsWith(".js")) return "text/javascript";
        if (lowerPath.endsWith(".json")) return "application/json";
        if (lowerPath.endsWith(".png")) return "image/png";
        if (lowerPath.endsWith(".jpg") || lowerPath.endsWith(".jpeg")) return "image/jpeg";
        if (lowerPath.endsWith(".gif")) return "image/gif";
        if (lowerPath.endsWith(".svg")) return "image/svg+xml";
        if (lowerPath.endsWith(".woff")) return "font/woff";
        if (lowerPath.endsWith(".woff2")) return "font/woff2";
        if (lowerPath.endsWith(".ttf")) return "font/ttf";
        if (lowerPath.endsWith(".otf")) return "font/otf";
        if (lowerPath.endsWith(".eot")) return "application/vnd.ms-fontobject";
        return "application/octet-stream";
    }
}
