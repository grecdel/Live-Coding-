package io.github.grecdel.pulsecode;

import android.app.Activity;
import android.content.ContentResolver;
import android.content.ContentValues;
import android.content.Intent;
import android.content.pm.PackageInfo;
import android.content.res.AssetManager;
import android.graphics.Color;
import android.database.Cursor;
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
import android.webkit.PermissionRequest;
import android.webkit.GeolocationPermissions;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;

import java.io.File;
import java.io.FileOutputStream;
import java.io.ByteArrayInputStream;
import java.nio.charset.StandardCharsets;
import java.util.UUID;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import org.json.JSONObject;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.util.HashMap;
import java.util.Collections;
import java.util.Map;

/**
 * Pulse pour Android : le site complet, embarqué dans l'application.
 * Les fichiers du site sont servis depuis les assets sous une origine https
 * locale (https://pulse.local/), ce qui permet au localStorage (progression)
 * et à Web Audio de fonctionner comme dans un navigateur.
 *
 * Le site parle à l'appli par l'objet JavaScript « PulseAndroid » :
 *  - begin/append/finish/abortWav : écriture WAV par blocs bornés ;
 *  - shareWav()           : ouvre « Partager » (messagerie, mail…) avec le dernier enregistrement ;
 *  - setDarkBars(sombre)  : accorde les barres du téléphone au thème clair/sombre ;
 *  - appInfo()            : version installée et « installée par Google Play ? » (pour les mises à jour) ;
 *  - openUpdate(lien)     : ouvre le téléchargement de la nouvelle version (seulement nos liens officiels).
 */
public class MainActivity extends Activity {
    private static final String START_URL = NativePolicy.START_URL;
    private static final String DOCUMENT_CSP =
        "default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; font-src 'self'; " +
        "img-src 'self' data: blob:; media-src 'self' blob: data:; connect-src " + NativePolicy.VERSION_URL +
        "; base-uri 'none'; object-src 'none'; frame-src 'none'; worker-src 'none'; frame-ancestors 'none'; form-action 'none'";
    private static final int OPEN_PROJECT = 201, SAVE_PROJECT = 202;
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
    private volatile Uri lastWav; // dernier enregistrement, pour le bouton « Envoyer »

    // addJavascriptInterface ne fournit pas l'origine de la frame appelante.
    // Toutes les navigations et ressources sont donc confinées, avec une
    // seconde barrière CSP. Ce flag est une défense en profondeur, pas une authentification.
    private volatile boolean trustedPage, destroyed;
    private final Object wavLock = new Object();
    private WavExport wavExport;
    private String wavToken;
    private final Object projectLock = new Object();
    private PendingProject pendingProject;
    private final ExecutorService documentIo = Executors.newSingleThreadExecutor();

    private static final class PendingProject {
        final String id;
        final boolean save;
        final byte[] data;
        PendingProject(String id, boolean save, byte[] data) { this.id = id; this.save = save; this.data = data; }
    }

    private boolean mayUseBridge() { return trustedPage && !destroyed; }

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
        s.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        s.setJavaScriptCanOpenWindowsAutomatically(false);
        s.setSupportMultipleWindows(false);
        s.setAllowFileAccessFromFileURLs(false);
        s.setAllowUniversalAccessFromFileURLs(false);
        if (Build.VERSION.SDK_INT >= 26) s.setSafeBrowsingEnabled(true);
        WebView.setWebContentsDebuggingEnabled(false);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        s.setTextZoom(100);
        web.addJavascriptInterface(new Bridge(), "PulseAndroid");

        final AssetManager assets = getAssets();
        web.setWebChromeClient(new WebChromeClient() {
            @Override public void onPermissionRequest(PermissionRequest request) { request.deny(); }
            @Override public void onGeolocationPermissionsShowPrompt(String origin, GeolocationPermissions.Callback callback) {
                callback.invoke(origin, false, false);
            }
        });
        web.setWebViewClient(new WebViewClient() {
            @Override
            public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest req) {
                String url = req.getUrl().toString();
                String path = NativePolicy.assetPath(url, req.getMethod(), req.isForMainFrame());
                if (path == null) {
                    if (NativePolicy.allowVersionFetch(url, req.getMethod(), req.isForMainFrame()) ||
                        NativePolicy.allowEmbeddedMedia(url, req.getMethod(), req.isForMainFrame())) return null;
                    return blocked(403, "Forbidden");
                }
                String ext = path.substring(path.lastIndexOf('.') + 1);
                String mime = MIME.get(ext);
                if (mime == null) return blocked(403, "Forbidden");
                try {
                    InputStream in = assets.open("www/" + path);
                    WebResourceResponse r = new WebResourceResponse(mime, "UTF-8", in);
                    Map<String, String> h = new HashMap<>();
                    h.put("Cache-Control", "no-store");
                    h.put("X-Content-Type-Options", "nosniff");
                    if ("index.html".equals(path)) h.put("Content-Security-Policy", DOCUMENT_CSP);
                    r.setResponseHeaders(h);
                    return r;
                } catch (IOException e) {
                    return blocked(404, "Not Found");
                }
            }

            @Override public void onPageStarted(WebView view, String url, android.graphics.Bitmap icon) {
                trustedPage = NativePolicy.isLocalPage(url);
                if (!trustedPage && !destroyed) {
                    view.stopLoading();
                    view.loadUrl(START_URL);
                }
            }
            @Override public void onPageFinished(WebView view, String url) {
                trustedPage = !destroyed && NativePolicy.isLocalPage(url) && NativePolicy.isLocalPage(view.getUrl());
            }

            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest req) {
                String url = req.getUrl().toString();
                if (req.isForMainFrame() && NativePolicy.isLocalPage(url) && "GET".equals(req.getMethod())) return false;
                if (req.isForMainFrame() && req.hasGesture() && NativePolicy.isOfficialLink(url)) openExternalOnUi(url);
                return true; // aucune autre navigation dans la WebView du pont Java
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

        // Ne pas restaurer un ancien historique potentiellement non local.
        // La progression et le code restent dans le localStorage de la même origine.
        web.loadUrl(START_URL);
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

    private static WebResourceResponse blocked(int status, String reason) {
        return new WebResourceResponse("text/plain", "UTF-8", status, reason,
            Collections.emptyMap(), new ByteArrayInputStream(new byte[0]));
    }

    private void openExternalOnUi(String url) {
        try { startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse(url))); }
        catch (Exception ignored) { android.widget.Toast.makeText(this, "Aucun navigateur disponible.", android.widget.Toast.LENGTH_SHORT).show(); }
    }

    private WavExport.Target newWavTarget(String name) throws IOException {
        final String safe = NativePolicy.safeWavName(name);
        if (Build.VERSION.SDK_INT >= 29) {
            final ContentResolver cr = getContentResolver();
            ContentValues values = new ContentValues();
            values.put(MediaStore.MediaColumns.DISPLAY_NAME, safe);
            values.put(MediaStore.MediaColumns.MIME_TYPE, "audio/wav");
            values.put(MediaStore.MediaColumns.RELATIVE_PATH, Environment.DIRECTORY_DOWNLOADS + "/Pulse");
            values.put(MediaStore.MediaColumns.IS_PENDING, 1);
            final Uri uri = cr.insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, values);
            if (uri == null) throw new IOException("Création impossible");
            final OutputStream out;
            try {
                out = cr.openOutputStream(uri, "w");
                if (out == null) throw new IOException("Écriture impossible");
            } catch (IOException | RuntimeException e) {
                try { cr.delete(uri, null, null); } catch (Exception ignored) {}
                throw e;
            }
            return new WavExport.Target() {
                public OutputStream stream() { return out; }
                public String publish() throws IOException {
                    ContentValues ready = new ContentValues();
                    ready.put(MediaStore.MediaColumns.IS_PENDING, 0);
                    if (cr.update(uri, ready, null, null) != 1) throw new IOException("Publication impossible");
                    lastWav = uri; // uniquement après fermeture et publication
                    String actual = safe;
                    try (Cursor cursor = cr.query(uri, new String[]{MediaStore.MediaColumns.DISPLAY_NAME}, null, null, null)) {
                        if (cursor != null && cursor.moveToFirst() && cursor.getString(0) != null) actual = cursor.getString(0);
                    } catch (RuntimeException ignored) { /* fichier déjà publié, affichage du nom proposé */ }
                    return "Son enregistré dans Téléchargements/Pulse : " + actual;
                }
                public void rollback() { cr.delete(uri, null, null); }
            };
        }
        // Android 7–9 : répertoire propre à Pulse. Fichier temporaire, nom final unique.
        final File dir = getExternalFilesDir(Environment.DIRECTORY_MUSIC);
        if (dir == null || (!dir.isDirectory() && !dir.mkdirs())) throw new IOException("Dossier indisponible");
        final File temp = File.createTempFile(".pulse-wav-", ".part", dir);
        final OutputStream out;
        try { out = new FileOutputStream(temp); }
        catch (IOException | RuntimeException e) { temp.delete(); throw e; }
        return new WavExport.Target() {
            File published;
            public OutputStream stream() { return out; }
            public String publish() throws IOException {
                // createTempFile réserve un nom inédit ; seul ce fichier vide de notre transaction
                // peut être remplacé par le renommage, jamais un enregistrement précédent.
                String stem = safe.substring(0, safe.length() - 4);
                published = File.createTempFile(stem + "---", ".wav", dir);
                if (!temp.renameTo(published)) {
                    published.delete();
                    published = null;
                    throw new IOException("Renommage impossible");
                }
                lastWav = null; // pas de partage file:// (Android 7–9)
                return "Son enregistré dans Android/data/io.github.grecdel.pulsecode/files/Music : " + published.getName();
            }
            public void rollback() { temp.delete(); if (published != null) published.delete(); }
        };
    }

    private void abortWaveLocked() {
        if (wavExport != null) wavExport.abort();
        wavExport = null;
        wavToken = null;
    }

    private static void validateProjectJson(String text) throws Exception {
        JSONObject p = new JSONObject(text);
        Object version = p.get("version");
        Object code = p.get("code");
        if (p.length() != 3 || !"pulse-code".equals(p.get("format")) || !(version instanceof Number) ||
            ((Number) version).doubleValue() != 1 || !(code instanceof String) ||
            ((String) code).length() > NativePolicy.MAX_CODE_CHARS) throw new IOException("Morceau Pulse invalide");
        // Le parseur musical JS vérifie ensuite toutes les commandes avant
        // présentation du dialogue de confirmation. Java ne joue jamais ce texte.
    }

    private boolean beginDocument(final PendingProject pending) {
        if (!mayUseBridge() || !NativePolicy.validRequestId(pending.id)) return false;
        synchronized (projectLock) {
            if (pendingProject != null) return false;
            pendingProject = pending;
        }
        runOnUiThread(new Runnable() { @Override public void run() {
            if (!mayUseBridge()) { completeDocument(pending, "error", "Page Pulse indisponible."); return; }
            try {
                Intent intent = new Intent(pending.save ? Intent.ACTION_CREATE_DOCUMENT : Intent.ACTION_OPEN_DOCUMENT);
                intent.addCategory(Intent.CATEGORY_OPENABLE);
                // Certains fournisseurs Android classent .pulse comme un fichier générique.
                intent.setType(pending.save ? "application/json" : "*/*");
                if (pending.save) intent.putExtra(Intent.EXTRA_TITLE, "mon-morceau.pulse");
                startActivityForResult(intent, pending.save ? SAVE_PROJECT : OPEN_PROJECT);
            } catch (Exception e) { completeDocument(pending, "error", "Impossible d’ouvrir le sélecteur de fichiers."); }
        } });
        return true;
    }

    private static String jsString(String value) {
        return JSONObject.quote(value == null ? "" : value).replace("\u2028", "\\u2028").replace("\u2029", "\\u2029");
    }

    private void completeDocument(final PendingProject pending, final String status, final String text) {
        runOnUiThread(new Runnable() { @Override public void run() {
            synchronized (projectLock) {
                if (pendingProject != pending) return;
                pendingProject = null;
            }
            if (!mayUseBridge() || web == null) return;
            web.evaluateJavascript("window.PulseApp && PulseApp.onNativeProjectResult(" +
                jsString(pending.id) + "," + jsString(status) + "," + jsString(text) + ")", null);
        } });
    }

    @Override protected void onActivityResult(int requestCode, int resultCode, Intent data) {
        super.onActivityResult(requestCode, resultCode, data);
        final PendingProject pending;
        synchronized (projectLock) { pending = pendingProject; }
        if (pending == null || requestCode != (pending.save ? SAVE_PROJECT : OPEN_PROJECT)) return;
        if (resultCode != RESULT_OK || data == null || data.getData() == null) {
            completeDocument(pending, resultCode == RESULT_CANCELED ? "cancel" : "error", "Aucun fichier sélectionné.");
            return;
        }
        final Uri uri = data.getData();
        if (!"content".equals(uri.getScheme())) { completeDocument(pending, "error", "Type de fichier non autorisé."); return; }
        try {
            documentIo.execute(new Runnable() { @Override public void run() {
                try {
                    if (pending.save) {
                        try (OutputStream out = getContentResolver().openOutputStream(uri, "wt")) {
                            if (out == null) throw new IOException("Écriture impossible");
                            out.write(pending.data);
                        }
                        completeDocument(pending, "saved", "");
                    } else {
                        byte[] bytes = NativePolicy.readProject(getContentResolver().openInputStream(uri));
                        String contents = NativePolicy.projectText(bytes);
                        validateProjectJson(contents);
                        completeDocument(pending, "opened", contents);
                    }
                } catch (Exception e) {
                    completeDocument(pending, "error", pending.save ?
                        "Impossible d’enregistrer le morceau. Le fichier choisi peut être incomplet : vérifie-le." :
                        "Impossible de lire ce morceau Pulse (format, taille ou accès au fichier).");
                }
            } });
        } catch (RuntimeException e) { completeDocument(pending, "error", "Le sélecteur de fichiers a été interrompu."); }
    }

    /** Objet visible depuis le site sous le nom « PulseAndroid ». */
    private class Bridge {
        @JavascriptInterface
        public void setDarkBars(final boolean dark) {
            if (!mayUseBridge()) return;
            runOnUiThread(new Runnable() { @Override public void run() { if (mayUseBridge()) applyBars(dark); } });
        }

        /** Débute une transaction PCM16. Le premier bloc est exactement l'en-tête RIFF. */
        @JavascriptInterface public String beginWav(String header64, String name) {
            if (!mayUseBridge() || !NativePolicy.validBase64(header64, NativePolicy.WAV_HEADER)) return "";
            synchronized (wavLock) {
                if (wavExport != null || !mayUseBridge()) return "";
                try {
                    byte[] header = Base64.decode(header64, Base64.NO_WRAP);
                    NativePolicy.wavSize(header); // valider avant de créer un fichier visible
                    wavExport = new WavExport(header, newWavTarget(name));
                    wavToken = UUID.randomUUID().toString();
                    return wavToken;
                } catch (Exception e) { abortWaveLocked(); return ""; }
            }
        }
        @JavascriptInterface public boolean appendWav(String token, int offset, String block64) {
            if (!mayUseBridge()) return false;
            synchronized (wavLock) {
                if (wavExport == null || !wavToken.equals(token)) return false;
                try {
                    if (!NativePolicy.validBase64(block64, NativePolicy.WAV_CHUNK_BYTES)) throw new IOException("Bloc invalide");
                    wavExport.append(offset, Base64.decode(block64, Base64.NO_WRAP));
                    return true;
                } catch (Exception e) { abortWaveLocked(); return false; }
            }
        }
        @JavascriptInterface public String finishWav(String token) {
            if (!mayUseBridge()) return "";
            synchronized (wavLock) {
                if (wavExport == null || !wavToken.equals(token)) return "";
                try { return wavExport.finish(); }
                catch (Exception e) { abortWaveLocked(); return ""; }
                finally { wavExport = null; wavToken = null; }
            }
        }
        @JavascriptInterface public void abortWav(String token) {
            if (!mayUseBridge()) return;
            synchronized (wavLock) {
                if (wavExport != null && wavToken.equals(token)) abortWaveLocked();
            }
        }
        @JavascriptInterface public boolean openProject(String id) { return beginDocument(new PendingProject(id, false, null)); }
        @JavascriptInterface public boolean saveProject(String id, String json) {
            if (!mayUseBridge() || json == null || json.length() > NativePolicy.MAX_PROJECT_BYTES) return false;
            try {
                byte[] bytes = json.getBytes(StandardCharsets.UTF_8);
                if (bytes.length > NativePolicy.MAX_PROJECT_BYTES) return false;
                validateProjectJson(json);
                return beginDocument(new PendingProject(id, true, bytes));
            } catch (Exception e) { return false; }
        }
        @JavascriptInterface public boolean openExternal(String url) {
            if (!mayUseBridge() || !NativePolicy.isOfficialLink(url)) return false;
            runOnUiThread(new Runnable() { @Override public void run() { if (mayUseBridge()) openExternalOnUi(url); } });
            return true;
        }

        @JavascriptInterface
        public String appInfo() {
            if (!mayUseBridge()) return "{}";
            try {
                PackageInfo pi = getPackageManager().getPackageInfo(getPackageName(), 0);
                String inst = null;
                try { inst = getPackageManager().getInstallerPackageName(getPackageName()); } catch (Exception e) { /* inconnu */ }
                boolean store = "com.android.vending".equals(inst);
                return new JSONObject().put("version", pi.versionName).put("code", pi.versionCode).put("store", store).toString();
            } catch (Exception e) {
                return "{}";
            }
        }

        @JavascriptInterface
        public boolean openUpdate(final String url) {
            // seulement la page officielle de Pulse Code : jamais un lien venu d'ailleurs
            if (!mayUseBridge() || !NativePolicy.isOfficialUpdate(url)) return false;
            runOnUiThread(new Runnable() {
                @Override public void run() {
                    if (mayUseBridge()) openExternalOnUi(url);
                }
            });
            return true;
        }

        @JavascriptInterface public boolean canShareWav() { return mayUseBridge() && lastWav != null; }

        @JavascriptInterface
        public boolean shareWav() {
            if (!mayUseBridge()) return false;
            final Uri u = lastWav;
            if (u == null) return false;
            runOnUiThread(new Runnable() {
                @Override public void run() {
                    if (!mayUseBridge()) return;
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
    public void onBackPressed() {
        if (web.canGoBack()) web.goBack();
        else super.onBackPressed();
    }

    @Override
    protected void onPause() {
        // coupe la musique quand l'application passe en arrière-plan
        // (et termine proprement un enregistrement en cours pour ne pas le perdre)
        if (mayUseBridge()) web.evaluateJavascript("window.PulseApp ? PulseApp.pause() : (window.Pulse && Pulse.stop())", null);
        super.onPause();
    }

    @Override
    protected void onDestroy() {
        destroyed = true;
        trustedPage = false;
        synchronized (wavLock) { abortWaveLocked(); }
        synchronized (projectLock) { pendingProject = null; }
        documentIo.shutdownNow();
        if (web != null) {
            web.removeJavascriptInterface("PulseAndroid");
            web.stopLoading();
            web.destroy();
        }
        super.onDestroy();
    }
}
