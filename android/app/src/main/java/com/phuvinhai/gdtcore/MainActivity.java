package com.phuvinhai.gdtcore;

import android.app.AlertDialog;
import android.content.Context;
import android.graphics.Color;
import android.os.Build;
import android.os.Bundle;
import android.text.InputFilter;
import android.text.InputType;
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

public class MainActivity extends BridgeActivity {
    private AlertDialog activeInputDialog;

    @Override
    public void onCreate(Bundle savedInstanceState) {
        requestWindowFeature(Window.FEATURE_NO_TITLE);
        configureWindow();
        super.onCreate(savedInstanceState);
        configureWebView();
        bridge.getWebView().addJavascriptInterface(new AndroidInputBridge(), "AndroidInputBridge");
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
        WebSettings settings = bridge.getWebView().getSettings();
        settings.setDomStorageEnabled(true);
        settings.setDatabaseEnabled(true);
        settings.setAllowFileAccess(true);
        settings.setAllowContentAccess(true);
        settings.setMediaPlaybackRequiresUserGesture(false);
        settings.setUseWideViewPort(true);
        settings.setLoadWithOverviewMode(true);
        settings.setSupportZoom(false);
        settings.setTextZoom(100);
        settings.setBuiltInZoomControls(false);
        settings.setDisplayZoomControls(false);
        bridge.getWebView().setFocusable(true);
        bridge.getWebView().setFocusableInTouchMode(true);
        bridge.getWebView().requestFocusFromTouch();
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
                                | WindowManager.LayoutParams.SOFT_INPUT_STATE_ALWAYS_VISIBLE
                );
            }

            editor.requestFocus();
            editor.postDelayed(() -> {
                InputMethodManager imm = (InputMethodManager) getSystemService(Context.INPUT_METHOD_SERVICE);
                if (imm != null) {
                    imm.showSoftInput(editor, InputMethodManager.SHOW_IMPLICIT);
                }
            }, 120);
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
}
