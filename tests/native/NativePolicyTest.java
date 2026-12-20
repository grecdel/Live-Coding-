package io.github.grecdel.pulsecode;

import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.FilterOutputStream;
import java.io.IOException;
import java.io.OutputStream;
import java.nio.ByteBuffer;
import java.nio.ByteOrder;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Paths;
import java.util.Arrays;
import java.util.Base64;

public final class NativePolicyTest {
    private static int assertions;
    static void check(boolean value, String label) {
        assertions++;
        if (!value) throw new AssertionError(label);
    }
    interface Action { void run() throws Exception; }
    static void reject(Action test, String label) throws Exception {
        assertions++;
        try { test.run(); } catch (IOException expected) { return; }
        throw new AssertionError("Devait refuser : " + label);
    }

    static byte[] header(int frames, int rate) {
        ByteBuffer b = ByteBuffer.allocate(44).order(ByteOrder.LITTLE_ENDIAN);
        return b.put("RIFF".getBytes(StandardCharsets.US_ASCII)).putInt(36 + frames * 4)
            .put("WAVEfmt ".getBytes(StandardCharsets.US_ASCII)).putInt(16)
            .putShort((short) 1).putShort((short) 2).putInt(rate).putInt(rate * 4)
            .putShort((short) 4).putShort((short) 16).put("data".getBytes(StandardCharsets.US_ASCII))
            .putInt(frames * 4).array();
    }

    static class Target implements WavExport.Target {
        ByteArrayOutputStream data = new ByteArrayOutputStream();
        boolean closed, published, rolledBack, failWrite, failClose, failPublish;
        OutputStream stream = new FilterOutputStream(data) {
            @Override public void write(byte[] b, int off, int len) throws IOException {
                if (failWrite) throw new IOException("écriture impossible");
                data.write(b, off, len);
            }
            @Override public void close() throws IOException {
                closed = true;
                if (failClose) throw new IOException("fermeture impossible");
            }
        };
        public OutputStream stream() { return stream; }
        public String publish() throws IOException {
            check(closed, "fermeture avant publication");
            if (failPublish) throw new IOException("MediaStore indisponible");
            published = true;
            return "OK";
        }
        public void rollback() { rolledBack = true; }
    }

    public static void main(String[] args) throws Exception {
        final String o = "https://pulse.local";
        check(NativePolicy.isLocalPage(o+"/index.html#studio"), "vue locale");
        check("index.html".equals(NativePolicy.assetPath(o+"/", "GET", true)), "racine");
        for (String p : new String[]{"/js/app.js","/js/engine.js","/js/theme.js","/js/content.js","/js/avatars.js","/js/icons.js","/js/changelog.js","/css/style.css","/fonts/space-grotesk.woff2","/fonts/jetbrains-mono.woff2"}) {
            check(p.substring(1).equals(NativePolicy.assetPath(o+p,"GET",false)), p);
            check(NativePolicy.assetPath(o+p,"GET",true)==null, "pas de script en mainframe");
        }
        for (String u : new String[]{
            "http://pulse.local/index.html","https://pulse.local:443/index.html","https://pulse.local:8443/index.html",
            "https://pulse.local.evil.invalid/index.html","https://pulse.local@evil.invalid/index.html","https://user@pulse.local/index.html",
            "https://%70ulse.local/index.html","https://PULSE.LOCAL/index.html","https://pulse.local./index.html",
            o+"/%69ndex.html",o+"/../index.html",o+"/js/../index.html",o+"/js/%2e%2e/index.html",
            o+"/index.html?x=1",o+"/js/unknown.js",o+"/version.json",o+"/android/src/MainActivity.java",
            "content://pulse.local/index.html","file:///android_asset/index.html","javascript:void 0","about:blank",
            "data:text/html,hi", "https://raw.githubusercontent.com/grecdel/Live-Coding-/main/version.json"
        }) {
            check(NativePolicy.assetPath(u,"GET",true)==null, "mainframe rejetée : "+u);
            check(NativePolicy.assetPath(u,"GET",false)==null, "asset rejeté : "+u);
        }
        check(NativePolicy.assetPath(o+"/index.html","GET",false)==null, "iframe index rejetée");
        check(NativePolicy.assetPath(o+"/js/app.js","POST",false)==null, "méthode POST rejetée");
        check(NativePolicy.allowVersionFetch(NativePolicy.VERSION_URL,"GET",false),"mise à jour JSON");
        check(!NativePolicy.allowVersionFetch(NativePolicy.VERSION_URL,"GET",true),"version pas mainframe");
        check(!NativePolicy.allowVersionFetch(NativePolicy.VERSION_URL+"?x=1","GET",false),"query version rejeté");
        check(!NativePolicy.allowVersionFetch(NativePolicy.VERSION_URL,"POST",false),"POST version rejeté");
        check(NativePolicy.allowEmbeddedMedia("data:image/svg+xml,<svg/>","GET",false),"icône");
        check(!NativePolicy.allowEmbeddedMedia("data:text/html,<html/>","GET",false),"data HTML");
        check(!NativePolicy.allowEmbeddedMedia("data:image/svg+xml,<svg/>","GET",true),"data mainframe");
        check(NativePolicy.allowEmbeddedMedia("blob:https://pulse.local/uuid","GET",false),"lecture audio blob");
        for(String url:new String[]{"https://strudel.cc","https://strudel.cc/","https://github.com/hundredrabbits/Orca"}) check(NativePolicy.isOfficialLink(url),"lien autorisé");
        for(String url:new String[]{"https://strudel.cc.evil.invalid/","http://strudel.cc/","https://strudel.cc@evil.invalid/","intent://strudel.cc/","file:///etc/passwd","https://strudel.cc/?foo=1","https://github.com/grecdel/Live-Coding-/anything"})check(!NativePolicy.isOfficialLink(url),"lien rejeté");
        check(NativePolicy.isOfficialUpdate(NativePolicy.APK_URL),"URL APK exacte");
        for(String url:new String[]{NativePolicy.APK_URL+"?foo=1",NativePolicy.APK_URL+"/other","https://github.com/grecdel/Live-Coding-/evil.apk","https://github.com/grecdel/Live-Coding-/raw/main/android/dist/../evil.apk"})check(!NativePolicy.isOfficialUpdate(url),"URL APK rejetée");
        check(NativePolicy.validRequestId("12")&&!NativePolicy.validRequestId("1'")&&!NativePolicy.validRequestId(""),"identifiant pont");
        for(String name:new String[]{null,"../../test.wav","/storage/x","..",new String(new char[1000]).replace((char)0,'x'),"musique.WAV","💥.wav"}){
            String safe=NativePolicy.safeWavName(name);
            check(safe.matches("[A-Za-z0-9._-]+\\.wav")&&!safe.startsWith(".")&&safe.length()<=68,"nom borné : "+safe);
        }

        for(int rate:new int[]{44100,48000,96000}){
            byte[] hdr = header(1024,rate);
            check(NativePolicy.wavSize(hdr)==4140,"header PCM "+rate);
            String base64=Base64.getEncoder().encodeToString(hdr);
            check(NativePolicy.validBase64(base64,44),"base64 header");
            check(!NativePolicy.validBase64(base64,43),"base64 trop grand");
        }
        check(!NativePolicy.validBase64("AAAA\n",4)&&!NativePolicy.validBase64("!!!!",4)&&!NativePolicy.validBase64("====",4),"base64 invalide");
        for (int off : new int[]{0,4,8,12,16,20,22,24,28,32,34,36,40}) {
            byte[] b=header(1024,48000); b[off]^=0x40;
            reject(()->NativePolicy.wavSize(b),"champ header "+off);
        }
        reject(()->NativePolicy.wavSize(header(0,48000)),"audio vide");
        reject(()->NativePolicy.wavSize(header(48000*301,48000)),"durée");
        reject(()->NativePolicy.wavSize(header(192000*300,192000)),"taille >64 Mio");
        reject(()->NativePolicy.wavSize(new byte[43]),"en-tête tronqué");

        Target success = new Target();
        WavExport good=new WavExport(header(4,48000),success);
        good.append(44,new byte[8]); good.append(52,new byte[8]);
        check("OK".equals(good.finish()),"publication");
        check(success.published&&!success.rolledBack&&success.data.size()==60,"écriture complète");
        good.abort();check(!success.rolledBack,"fichier fini jamais annulé");
        Target incomplete=new Target(); WavExport partial=new WavExport(header(4,48000),incomplete);
        reject(()->partial.finish(),"export incomplet");
        check(incomplete.rolledBack&&!incomplete.published,"rollback incomplet");
        Target wrongOffset=new Target(); WavExport bad=new WavExport(header(4,48000),wrongOffset);
        reject(()->bad.append(43,new byte[4]),"offset");
        check(wrongOffset.rolledBack&&!wrongOffset.published,"rollback offset");
        Target tooMuch=new Target(); WavExport overflow=new WavExport(header(4,48000),tooMuch);
        reject(()->overflow.append(44,new byte[17]),"taille totale");
        check(tooMuch.rolledBack&&!tooMuch.published,"rollback taille");
        Target fail=new Target(); WavExport write=new WavExport(header(4,48000),fail);
        fail.failWrite=true; reject(()->write.append(44,new byte[16]),"échec écriture");
        check(fail.rolledBack&&!fail.published,"rollback écriture");
        Target failClose=new Target(); WavExport closing=new WavExport(header(4,48000),failClose);
        closing.append(44,new byte[16]); failClose.failClose=true; reject(()->closing.finish(),"échec fermeture");
        check(failClose.rolledBack&&!failClose.published,"rollback fermeture");
        Target failPublish=new Target(); WavExport publishing=new WavExport(header(4,48000),failPublish);
        publishing.append(44,new byte[16]); failPublish.failPublish=true; reject(()->publishing.finish(),"échec publication");
        check(failPublish.rolledBack&&!failPublish.published,"rollback publication");
        Target cancelled=new Target(); new WavExport(header(4,48000),cancelled).abort();
        check(cancelled.rolledBack&&!cancelled.published,"abandon");

        byte[] utf8="{\"code\":\"note(\\\"c3\\\") // été\",\"format\":\"pulse-code\",\"version\":1}".getBytes(StandardCharsets.UTF_8);
        check(Arrays.equals(utf8,NativePolicy.readProject(new ByteArrayInputStream(utf8))),"lecteur fichiers");
        check(NativePolicy.projectText(utf8).contains("été"),"UTF8");
        reject(()->NativePolicy.readProject(new ByteArrayInputStream(new byte[NativePolicy.MAX_PROJECT_BYTES+1])),"taille projet");
        reject(()->NativePolicy.projectText(new byte[]{(byte)0xc3,0x28}),"UTF8 invalide");
        reject(()->NativePolicy.readProject(null),"null stream");
        if (args.length > 0) {
            byte[] wav=Files.readAllBytes(Paths.get(args[0]));
            check(NativePolicy.wavSize(Arrays.copyOf(wav,44))==wav.length,"WAV réellement généré par Pulse JS");
            Target recording=new Target(); WavExport exported=new WavExport(Arrays.copyOf(wav,44),recording);
            for (int offset=44;offset<wav.length;offset+=NativePolicy.WAV_CHUNK_BYTES)
                exported.append(offset,Arrays.copyOfRange(wav,offset,Math.min(wav.length,offset+NativePolicy.WAV_CHUNK_BYTES)));
            exported.finish(); check(Arrays.equals(wav,recording.data.toByteArray()),"WAV réel préservé octet par octet");
        }
        System.out.println("OK — "+assertions+" assertions de politique native et de transaction WAV");
    }
}
