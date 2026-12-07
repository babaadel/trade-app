package com.babaadel.trade;

import android.os.Bundle;
import android.print.PrintAttributes;
import android.print.PrintDocumentAdapter;
import android.print.PrintManager;
import android.webkit.JavascriptInterface;
import android.webkit.WebView;
import android.webkit.WebViewClient;

import com.getcapacitor.BridgeActivity;

/* Android WebView ignores window.print(), so the page calls AndroidPrint.print(html, title),
   which opens the system print dialog (print to a printer or "Save as PDF"). */
public class MainActivity extends BridgeActivity {
    private WebView printView;

    @Override
    public void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        if (this.bridge != null && this.bridge.getWebView() != null) {
            this.bridge.getWebView().addJavascriptInterface(new PrintBridge(), "AndroidPrint");
        }
    }

    public class PrintBridge {
        @JavascriptInterface
        public void print(final String html, final String title) {
            runOnUiThread(new Runnable() {
                @Override
                public void run() {
                    final String name = (title == null || title.length() == 0) ? "document" : title;
                    final boolean[] started = new boolean[] {false};
                    printView = new WebView(MainActivity.this);
                    printView.setWebViewClient(new WebViewClient() {
                        @Override
                        public void onPageFinished(WebView view, String url) {
                            if (started[0]) return;
                            started[0] = true;
                            PrintManager pm = (PrintManager) getSystemService(PRINT_SERVICE);
                            PrintDocumentAdapter adapter = view.createPrintDocumentAdapter(name);
                            pm.print(name, adapter, new PrintAttributes.Builder().build());
                        }
                    });
                    printView.loadDataWithBaseURL(null, html, "text/html", "UTF-8", null);
                }
            });
        }
    }
}
