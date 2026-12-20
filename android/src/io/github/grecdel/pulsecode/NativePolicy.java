package io.github.grecdel.pulsecode;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.net.URI;
import java.nio.ByteBuffer;
import java.nio.charset.CharacterCodingException;
import java.nio.charset.CodingErrorAction;
import java.nio.charset.StandardCharsets;
import java.util.Arrays;
import java.util.Collections;
import java.util.HashSet;
import java.util.Set;

/** Règles pures du pont WebView, testables sur une JVM sans Android. */
final class NativePolicy {
    static final String HOST = "pulse.local";
    static final String START_URL = "https://" + HOST + "/index.html";
    static final String VERSION_URL = "https://raw.githubusercontent.com/grecdel/Live-Coding-/main/version.json";
    static final String APK_URL = "https://github.com/grecdel/Live-Coding-/raw/main/android/dist/pulse.apk";
    static final int MAX_PROJECT_BYTES = 100_000;
    static final int MAX_CODE_CHARS = 16_384;
    static final int WAV_HEADER = 44;
    static final int MAX_WAV_BYTES = 64 * 1024 * 1024;
    static final int WAV_CHUNK_BYTES = 192 * 1024;

    private static final Set<String> ASSETS = Collections.unmodifiableSet(new HashSet<>(Arrays.asList(
        "/index.html", "/css/style.css", "/js/theme.js", "/js/engine.js", "/js/content.js", "/js/changelog.js",
        "/js/icons.js", "/js/avatars.js", "/js/app.js", "/fonts/space-grotesk.woff2", "/fonts/jetbrains-mono.woff2"
    )));
    private static final Set<String> LINKS = Collections.unmodifiableSet(new HashSet<>(Arrays.asList(
        "https://strudel.cc/", "https://tidalcycles.org/", "https://sonic-pi.net/",
        "https://supercollider.github.io/", "https://hydra.ojack.xyz/",
        "https://github.com/hundredrabbits/Orca", "https://toplap.org/",
        "https://algorave.com/", "https://club.tidalcycles.org/"
    )));

    private NativePolicy() {}

    private static URI local(String url) {
        if (url == null || url.length() > 4096) return null;
        try {
            URI u = new URI(url);
            // Autorité brute exacte : ni port, ni utilisateur, ni encodage de l'hôte.
            if (!"https".equals(u.getScheme()) || !HOST.equals(u.getRawAuthority()) || u.getRawQuery() != null) return null;
            return u;
        } catch (Exception e) { return null; }
    }

    static boolean isLocalPage(String url) {
        URI u = local(url);
        return u != null && ("/".equals(u.getRawPath()) || "/index.html".equals(u.getRawPath()));
    }

    /** Renvoie le chemin relatif dans les assets, jamais un chemin contrôlé par l'appelant. */
    static String assetPath(String url, String method, boolean mainFrame) {
        if (!"GET".equals(method)) return null;
        URI u = local(url);
        if (u == null || (mainFrame && !isLocalPage(url))) return null;
        String p = "/".equals(u.getRawPath()) ? "/index.html" : u.getRawPath();
        if (!ASSETS.contains(p) || (!mainFrame && "/index.html".equals(p))) return null;
        if (!mainFrame && u.getRawFragment() != null) return null;
        return p.substring(1);
    }

    static boolean allowVersionFetch(String url, String method, boolean mainFrame) {
        return !mainFrame && "GET".equals(method) && VERSION_URL.equals(url);
    }

    static boolean allowEmbeddedMedia(String url, String method, boolean mainFrame) {
        // Icône/masque SVG inline et pré-écoute de WAV blob. CSP limite ces
        // schémas aux images et médias ; jamais navigation ou iframe.
        return !mainFrame && "GET".equals(method) && url != null &&
            ((url.length() <= 16_384 && url.startsWith("data:image/svg+xml,")) ||
             (url.length() <= 256 && url.startsWith("blob:https://" + HOST + "/")));
    }

    static boolean isOfficialLink(String url) {
        if (url == null || url.length() > 256) return false;
        // Les navigateurs normalisent parfois une racine sans slash final.
        return LINKS.contains(url) || (!url.endsWith("/") && LINKS.contains(url + "/"));
    }

    static boolean isOfficialUpdate(String url) { return APK_URL.equals(url); }
    static boolean validRequestId(String id) { return id != null && id.matches("[0-9]{1,16}"); }

    static String safeWavName(String name) {
        if (name == null) name = "";
        // Borne avant regex pour éviter des chaînes de nom géantes.
        String stem = name.substring(0, Math.min(name.length(), 128))
            .replaceAll("[^A-Za-z0-9._-]", "_").replaceFirst("^\\.+", "");
        if (stem.toLowerCase(java.util.Locale.ROOT).endsWith(".wav")) stem = stem.substring(0, stem.length() - 4);
        if (stem.length() > 64) stem = stem.substring(0, 64);
        if (stem.isEmpty() || stem.equals(".") || stem.equals("..")) stem = "ma-musique";
        return stem + ".wav";
    }

    /** Vérification de l'encodage compact AVANT allocation au décodage. */
    static boolean validBase64(String text, int maxBytes) {
        if (text == null || text.isEmpty() || maxBytes < 1 ||
            text.length() > 4L * ((maxBytes + 2L) / 3L) || text.length() % 4 != 0) return false;
        int pad = text.endsWith("==") ? 2 : text.endsWith("=") ? 1 : 0;
        if ((text.length() / 4L) * 3L - pad > maxBytes) return false;
        for (int i = 0; i < text.length() - pad; i++) {
            char c = text.charAt(i);
            if (!(c >= 'A' && c <= 'Z') && !(c >= 'a' && c <= 'z') &&
                !(c >= '0' && c <= '9') && c != '+' && c != '/') return false;
        }
        return true;
    }

    private static boolean ascii(byte[] b, int off, String s) {
        for (int i = 0; i < s.length(); i++) if ((b[off + i] & 255) != s.charAt(i)) return false;
        return true;
    }
    private static int u16(byte[] b, int off) { return (b[off] & 255) | ((b[off+1] & 255) << 8); }
    private static long u32(byte[] b, int off) { return u16(b, off) | ((long) u16(b, off+2) << 16); }

    /** Seul le PCM16 stéréo RIFF canonique produit par Pulse est accepté. */
    static int wavSize(byte[] header) throws IOException {
        if (header == null || header.length != WAV_HEADER || !ascii(header, 0, "RIFF") ||
            !ascii(header, 8, "WAVE") || !ascii(header, 12, "fmt ") || !ascii(header, 36, "data") ||
            u32(header, 16) != 16 || u16(header, 20) != 1 || u16(header, 22) != 2 ||
            u16(header, 32) != 4 || u16(header, 34) != 16) throw new IOException("Format WAV invalide");
        long rate = u32(header, 24), samples = u32(header, 40);
        long total = WAV_HEADER + samples;
        if (rate < 8_000 || rate > 192_000 || u32(header, 28) != rate * 4 ||
            samples <= 0 || samples % 4 != 0 || samples > rate * 300L * 4 || total > MAX_WAV_BYTES ||
            u32(header, 4) != total - 8) throw new IOException("Taille WAV invalide");
        return (int) total;
    }

    static byte[] readProject(InputStream in) throws IOException {
        try (InputStream source = in; ByteArrayOutputStream out = new ByteArrayOutputStream()) {
            if (source == null) throw new IOException("Aucun fichier");
            byte[] buf = new byte[4096];
            for (;;) {
                int n = source.read(buf);
                if (n < 0) break;
                if (n == 0) {
                    int one = source.read();
                    if (one < 0) break;
                    if (out.size() == MAX_PROJECT_BYTES) throw new IOException("Fichier trop volumineux");
                    out.write(one);
                } else {
                    if (n > MAX_PROJECT_BYTES - out.size()) throw new IOException("Fichier trop volumineux");
                    out.write(buf, 0, n);
                }
            }
            return out.toByteArray();
        }
    }

    static String projectText(byte[] bytes) throws CharacterCodingException, IOException {
        if (bytes == null || bytes.length == 0 || bytes.length > MAX_PROJECT_BYTES) throw new IOException("Taille de fichier invalide");
        // Pas de remplacement silencieux des octets mal formés.
        return StandardCharsets.UTF_8.newDecoder().onMalformedInput(CodingErrorAction.REPORT)
            .onUnmappableCharacter(CodingErrorAction.REPORT).decode(ByteBuffer.wrap(bytes)).toString();
    }
}
