package io.github.grecdel.pulsecode;

import android.app.Activity;
import android.content.ContentResolver;
import android.content.ContentValues;
import android.content.Intent;
import android.content.pm.PackageInfo;
import android.content.res.AssetManager;
import android.graphics.Color;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Environment;
import android.provider.MediaStore;
import android.util.Base64;
import android.view.View;
import android.view.Window;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.webkit.JavascriptInterface;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;

import java.io.File;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.util.HashMap;
import java.util.Map;

/**
 * Pulse pour Android : le site complet, embarqué dans l'application.
 * Les fichiers du site sont servis depuis les assets sous une origine https
 * locale (https://pulse.local/), ce qui permet au localStorage (progression)
 * et à Web Audio de fonctionner comme dans un navigateur.
 *
 * Le site parle à l'appli par l'objet JavaScript « PulseAndroid » :
 *  - saveWav(base64, nom) : range un enregistrement .wav dans Téléchargements ;
 *  - shareWav()           : ouvre « Partager » (messagerie, mail…) avec le dernier enregistrement ;
 *  - setDarkBars(sombre)  : accorde les barres du téléphone au thème clair/sombre ;
 *  - appInfo()            : version installée et « installée par Google Play ? » (pour les mises à jour) ;
 *  - openUpdate(lien)     : ouvre le téléchargement de la nouvelle version (seulement nos liens officiels).
 */
public class MainActivity extends Activity {
    private static final String HOST = "pulse.local";
    private static final String START_URL = "https://" + HOST + "/index.html";
    private static final int DARK = Color.rgb(11, 11, 20);
    private static final int LIGHT = Color.rgb(247, 246, 252);
    private static final Map<String, String> MIME = new HashMap<>();
    static {
        MIME.put("html", "text/html");
        MIME.put("css", "text/css");
        MIME.put("js", "application/javascript");
        MIME.put("json", "application/json");
        MIME.put("png", "image/png");
        MIME.put("svg", "image/svg+xml");
        MIME.put("woff2", "font/woff2");
        MIME.put("ttf", "font/ttf");
    }

    private WebView web;
    private FrameLayout root;
    private Uri lastWav; // dernier enregistrement, pour le bouton « Envoyer »

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);

        // Android 15+ dessine l'appli sous les barres du téléphone (« bord à bord ») :
        // on laisse une marge de la taille de ces barres pour ne rien cacher.
        root = new FrameLayout(this);
        root.setBackgroundColor(DARK);
        web = new WebView(this);
        web.setBackgroundColor(DARK);
        web.setOverScrollMode(View.OVER_SCROLL_NEVER);
        root.addView(web, new FrameLayout.LayoutParams(-1, -1));
        root.setOnApplyWindowInsetsListener(new View.OnApplyWindowInsetsListener() {
            @Override
            public WindowInsets onApplyWindowInsets(View v, WindowInsets in) {
                int l, t, r, b;
                if (Build.VERSION.SDK_INT >= 30) {
                    android.graphics.Insets i = in.getInsets(WindowInsets.Type.systemBars() | WindowInsets.Type.displayCutout() | WindowInsets.Type.ime());
                    l = i.left; t = i.top; r = i.right; b = i.bottom;
                } else {
                    l = in.getSystemWindowInsetLeft(); t = in.getSystemWindowInsetTop();
                    r = in.getSystemWindowInsetRight(); b = in.getSystemWindowInsetBottom();
                }
                v.setPadding(l, t, r, b);
                return in;
            }
        });
        setContentView(root);
        applyBars(true);

        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setDatabaseEnabled(true);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        s.setTextZoom(100);
        web.addJavascriptInterface(new Bridge(), "PulseAndroid");

        final AssetManager assets = getAssets();
        web.setWebChromeClient(new WebChromeClient());
        web.setWebViewClient(new WebViewClient() {
            @Override
            public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest req) {
                Uri u = req.getUrl();
                if (!HOST.equals(u.getHost())) return null; // polices Google, etc.
                String path = u.getPath();
                if (path == null || path.equals("/") || path.isEmpty()) path = "/index.html";
                String ext = path.substring(path.lastIndexOf('.') + 1).toLowerCase();
                String mime = MIME.containsKey(ext) ? MIME.get(ext) : "application/octet-stream";
                try {
                    InputStream in = assets.open("www" + path);
                    WebResourceResponse r = new WebResourceResponse(mime, "UTF-8", in);
                    Map<String, String> h = new HashMap<>();
                    h.put("Cache-Control", "no-cache");
                    r.setResponseHeaders(h);
                    return r;
                } catch (IOException e) {
                    return new WebResourceResponse("text/plain", "UTF-8", 404, "Not Found", null, null);
                }
            }

            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest req) {
                Uri u = req.getUrl();
                if (HOST.equals(u.getHost())) return false;
                // liens externes (Strudel, TOPLAP...) : ouverts dans le navigateur
                try {
                    startActivity(new Intent(Intent.ACTION_VIEW, u));
                } catch (Exception ignored) { }
                return true;
            }
        });

        // Bouton / geste « retour » : Android 13+ passe par ce rappel (Android 16 n'appelle plus onBackPressed)
        if (Build.VERSION.SDK_INT >= 33) {
            getOnBackInvokedDispatcher().registerOnBackInvokedCallback(
                android.window.OnBackInvokedDispatcher.PRIORITY_DEFAULT,
                new android.window.OnBackInvokedCallback() {
                    @Override public void onBackInvoked() {
                        if (web.canGoBack()) web.goBack(); else finish();
                    }
                });
        }

        if (savedInstanceState != null) web.restoreState(savedInstanceState);
        else web.loadUrl(START_URL);
    }

    /** Couleur du fond et des icônes des barres du téléphone selon le thème. */
    @SuppressWarnings("deprecation")
    private void applyBars(boolean dark) {
        int c = dark ? DARK : LIGHT;
        root.setBackgroundColor(c);
        web.setBackgroundColor(c);
        Window w = getWindow();
        if (Build.VERSION.SDK_INT < 35) {
            w.setStatusBarColor(c);
            w.setNavigationBarColor(c);
        }
        if (Build.VERSION.SDK_INT >= 30) {
            WindowInsetsController ic = w.getInsetsController();
            if (ic != null) {
                int light = WindowInsetsController.APPEARANCE_LIGHT_STATUS_BARS | WindowInsetsController.APPEARANCE_LIGHT_NAVIGATION_BARS;
                ic.setSystemBarsAppearance(dark ? 0 : light, light);
            }
        } else {
            int f = dark ? 0 : View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR;
            if (!dark && Build.VERSION.SDK_INT >= 26) f |= View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR;
            w.getDecorView().setSystemUiVisibility(f);
        }
    }

    /** Objet visible depuis le site sous le nom « PulseAndroid ». */
    private class Bridge {
        @JavascriptInterface
        public void setDarkBars(final boolean dark) {
            runOnUiThread(new Runnable() { @Override public void run() { applyBars(dark); } });
        }

        /** Enregistre un .wav ; renvoie une phrase pour l'utilisateur, ou "" en cas d'échec. */
        @JavascriptInterface
        public String saveWav(String base64, String name) {
            try {
                byte[] data = Base64.decode(base64, Base64.DEFAULT);
                String safe = name.replaceAll("[^A-Za-z0-9._-]", "_");
                if (!safe.endsWith(".wav")) safe += ".wav";
                if (Build.VERSION.SDK_INT >= 29) {
                    ContentResolver cr = getContentResolver();
                    ContentValues v = new ContentValues();
                    v.put(MediaStore.MediaColumns.DISPLAY_NAME, safe);
                    v.put(MediaStore.MediaColumns.MIME_TYPE, "audio/wav");
                    v.put(MediaStore.MediaColumns.RELATIVE_PATH, Environment.DIRECTORY_DOWNLOADS + "/Pulse");
                    Uri uri = cr.insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, v);
                    if (uri == null) return "";
                    OutputStream out = cr.openOutputStream(uri);
                    if (out == null) return "";
                    try { out.write(data); } finally { out.close(); }
                    lastWav = uri;
                    return "Son enregistré dans Téléchargements/Pulse : " + safe;
                } else {
                    // Android 7 à 9 : dossier de l'appli, sans demander de permission
                    File dir = getExternalFilesDir(Environment.DIRECTORY_MUSIC);
                    if (dir == null) return "";
                    dir.mkdirs();
                    FileOutputStream out = new FileOutputStream(new File(dir, safe));
                    try { out.write(data); } finally { out.close(); }
                    lastWav = null; // Android 7 à 9 : partage impossible sans composant en plus
                    return "Son enregistré dans Android/data/io.github.grecdel.pulsecode/files/Music : " + safe;
                }
            } catch (Exception e) {
                return "";
            }
        }

        @JavascriptInterface
        public String appInfo() {
            try {
                PackageInfo pi = getPackageManager().getPackageInfo(getPackageName(), 0);
                String inst = null;
                try { inst = getPackageManager().getInstallerPackageName(getPackageName()); } catch (Exception e) { /* inconnu */ }
                boolean store = "com.android.vending".equals(inst);
                return "{\"version\":\"" + pi.versionName + "\",\"code\":" + pi.versionCode + ",\"store\":" + store + "}";
            } catch (Exception e) {
                return "{}";
            }
        }

        @JavascriptInterface
        public boolean openUpdate(final String url) {
            // seulement la page officielle de Pulse Code : jamais un lien venu d'ailleurs
            if (url == null || !url.startsWith("https://github.com/grecdel/Live-Coding-/")) return false;
            runOnUiThread(new Runnable() {
                @Override public void run() {
                    try { startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse(url))); } catch (Exception e) { /* pas de navigateur */ }
                }
            });
            return true;
        }

        @JavascriptInterface
        public boolean shareWav() {
            final Uri u = lastWav;
            if (u == null) return false;
            runOnUiThread(new Runnable() {
                @Override public void run() {
                    try {
                        Intent send = new Intent(Intent.ACTION_SEND);
                        send.setType("audio/wav");
                        send.putExtra(Intent.EXTRA_STREAM, u);
                        send.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
                        startActivity(Intent.createChooser(send, "Envoyer ma musique"));
                    } catch (Exception e) { /* aucune appli pour partager */ }
                }
            });
            return true;
        }
    }

    @Override
    protected void onSaveInstanceState(Bundle out) {
        super.onSaveInstanceState(out);
        web.saveState(out);
    }

    @Override
    public void onBackPressed() {
        if (web.canGoBack()) web.goBack();
        else super.onBackPressed();
    }

    @Override
    protected void onPause() {
        // coupe la musique quand l'application passe en arrière-plan
        // (et termine proprement un enregistrement en cours pour ne pas le perdre)
        web.evaluateJavascript("window.PulseApp ? PulseApp.pause() : (window.Pulse && Pulse.stop())", null);
        super.onPause();
    }

    @Override
    protected void onDestroy() {
        if (web != null) web.destroy();
        super.onDestroy();
    }
}
