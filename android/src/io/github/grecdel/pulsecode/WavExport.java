package io.github.grecdel.pulsecode;

import java.io.IOException;
import java.io.OutputStream;

/** Transaction réutilisable : exactitude de taille/offset et publication uniquement après fermeture. */
final class WavExport {
    interface Target {
        OutputStream stream();
        String publish() throws IOException;
        void rollback();
    }

    private final Target target;
    private final int expected;
    private int written;
    private boolean terminal;

    WavExport(byte[] header, Target target) throws IOException {
        this.target = target;
        try {
            expected = NativePolicy.wavSize(header);
            target.stream().write(header);
            written = header.length;
        } catch (IOException | RuntimeException e) {
            abort();
            throw e;
        }
    }

    synchronized void append(int offset, byte[] bytes) throws IOException {
        if (terminal) throw new IOException("Export terminé");
        try {
            if (offset != written || bytes == null || bytes.length == 0 ||
                bytes.length > NativePolicy.WAV_CHUNK_BYTES || bytes.length > expected - written) {
                throw new IOException("Bloc audio invalide");
            }
            target.stream().write(bytes);
            written += bytes.length;
        } catch (IOException | RuntimeException e) {
            abort();
            throw e;
        }
    }

    synchronized String finish() throws IOException {
        if (terminal) throw new IOException("Export terminé");
        try {
            if (written != expected) throw new IOException("Export incomplet");
            target.stream().close();
            String result = target.publish();
            if (result == null || result.isEmpty()) throw new IOException("Publication impossible");
            terminal = true;
            return result;
        } catch (IOException | RuntimeException e) {
            abort();
            throw e;
        }
    }

    synchronized void abort() {
        if (terminal) return;
        terminal = true;
        try { target.stream().close(); } catch (Exception ignored) {}
        try { target.rollback(); } catch (Exception ignored) {}
    }
}
