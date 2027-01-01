package cl.copiplanner.mobile;

import android.app.Activity;
import android.app.AlertDialog;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.PackageInfo;
import android.content.pm.PackageManager;
import android.content.pm.Signature;
import android.net.ConnectivityManager;
import android.net.Uri;
import android.os.Build;
import android.provider.Settings;
import android.widget.Toast;
import androidx.core.content.FileProvider;
import org.json.JSONArray;
import org.json.JSONObject;
import java.io.*;
import java.net.*;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.*;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

/**
 * Downloads signed APKs from the public CopiPlanner GitHub release only.
 * It never evaluates downloaded scripts, stores tokens or bypasses Android's installer.
 */
final class NativeUpdater {
    private static final long CHECK_INTERVAL = 4L * 60 * 60 * 1000;
    private static final long JSON_LIMIT = 1024L * 1024;
    private static final String API = "https://api.github.com/repos/" + UpdatePolicy.REPO + "/releases/latest";
    private static final String AUTO = "wifi_auto_download";
    private final Activity activity;
    private final SharedPreferences prefs;
    private final File dir;
    private final ExecutorService worker = Executors.newSingleThreadExecutor();
    private boolean foreground, closed, busy, awaitingPermission;
    private AlertDialog dialog;
    private Release offered, ready;
    private File readyFile;
    private long dismissedBuild = -1;

    private static final class Release {
        final long code, size;
        final String version, sha, url;
        Release(long code, long size, String version, String sha, String url) {
            this.code = code; this.size = size; this.version = version; this.sha = sha; this.url = url;
        }
    }
    NativeUpdater(Activity activity) {
        this.activity = activity;
        prefs = activity.getSharedPreferences("copiplanner-updater-v1", Context.MODE_PRIVATE);
        dir = new File(activity.getCacheDir(), "copiplanner-updates");
    }
    void resume() {
        foreground = true;
        if (awaitingPermission) {
            awaitingPermission = false;
            if (activity.getPackageManager().canRequestPackageInstalls()) installReady();
            else toast("No se autorizó la instalación. Puedes reintentar desde Ajustes.");
            return;
        }
        if (ready != null && readyFile != null && readyFile.isFile()) {
            if (dismissedBuild != ready.code) presentReady();
        } else if (offered != null && dismissedBuild != offered.code && !busy) {
            presentOffer();
        } else check(false);
    }
    void pause() { foreground = false; }
    void close() {
        closed = true; foreground = false;
        if (dialog != null) dialog.dismiss();
        worker.shutdownNow();
    }
    private boolean visible() {
        return foreground && !closed && !activity.isFinishing() && !activity.isDestroyed();
    }
    private void toast(String s) { if (visible()) Toast.makeText(activity, s, Toast.LENGTH_LONG).show(); }
    private void ui(Runnable task) { activity.runOnUiThread(() -> { if (!closed && !activity.isDestroyed()) task.run(); }); }
    private boolean showDialog(AlertDialog.Builder builder) {
        if (!visible() || (dialog != null && dialog.isShowing())) return false;
        dialog = builder.create();
        dialog.setOnDismissListener(d -> dialog = null);
        dialog.show();
        return true;
    }
    void preferences() {
        showDialog(new AlertDialog.Builder(activity).setTitle("Actualizaciones de CopiPlanner")
                .setSingleChoiceItems(new String[]{"Descargar automáticamente por Wi-Fi", "Preguntar antes de descargar"},
                        prefs.getBoolean(AUTO, true) ? 0 : 1, (d, i) -> prefs.edit().putBoolean(AUTO, i == 0).apply())
                .setPositiveButton("Listo", null)
                .setNeutralButton("Buscar ahora", (d, w) -> {
                    // Wait for the preference dialog to dismiss before displaying the result.
                    new android.os.Handler(android.os.Looper.getMainLooper()).post(() -> check(true));
                }));
    }
    void check(boolean manual) {
        if (closed) return;
        if (busy) { if (manual) toast("Ya hay una comprobación o descarga en curso."); return; }
        if (manual) dismissedBuild = -1;
        if (ready != null && readyFile != null && readyFile.isFile()) { if (manual) presentReady(); return; }
        if (!manual && System.currentTimeMillis() - prefs.getLong("last_check", 0) < CHECK_INTERVAL) return;
        busy = true;
        if (manual) toast("Buscando actualizaciones en GitHub…");
        worker.execute(() -> {
            try {
                long installed = installedVersion();
                Release next = fetchRelease(installed);
                prefs.edit().putLong("last_check", System.currentTimeMillis()).apply();
                // Revalidate a previously downloaded file, even after app restart.
                File existing = next == null ? null : path(next);
                if (existing != null && existing.isFile()) {
                    if (!verified(existing, next)) { existing.delete(); existing = null; }
                } else existing = null;
                final File cached = existing;
                ui(() -> {
                    busy = false; offered = next; ready = null; readyFile = null;
                    if (next == null) { if (manual) toast("No hay una actualización de CopiPlanner disponible."); return; }
                    if (cached != null) { ready = next; readyFile = cached; presentReady(); return; }
                    if (prefs.getBoolean(AUTO, true) && unmetered() && dismissedBuild != next.code) download(next);
                    else presentOffer();
                });
            } catch (Exception e) {
                ui(() -> { busy = false; if (manual) toast("No se pudo consultar GitHub. Revisa tu conexión e inténtalo de nuevo."); });
            }
        });
    }
    private boolean unmetered() {
        ConnectivityManager c = (ConnectivityManager) activity.getSystemService(Context.CONNECTIVITY_SERVICE);
        return c != null && c.getActiveNetwork() != null && !c.isActiveNetworkMetered();
    }
    private void presentOffer() {
        Release r = offered;
        if (!visible() || r == null || dismissedBuild == r.code || busy) return;
        showDialog(new AlertDialog.Builder(activity).setTitle("Nueva versión de CopiPlanner")
                .setMessage("Versión " + r.version + " · compilación " + r.code +
                        "\nTamaño: " + (r.size + 1048575) / 1048576 + " MB.\n" +
                        "Descarga desde GitHub y actualiza encima de la aplicación actual.")
                .setNegativeButton("Más tarde", (d, w) -> dismissedBuild = r.code)
                .setOnCancelListener(d -> dismissedBuild = r.code)
                .setPositiveButton("Descargar", (d, w) -> download(r)));
    }
    private void download(Release r) {
        if (busy || closed) return;
        busy = true; toast("Descargando CopiPlanner en segundo plano…");
        worker.execute(() -> {
            File part = null;
            try {
                if (!dir.isDirectory() && !dir.mkdirs()) throw new IOException("cache");
                File target = path(r);
                part = new File(dir, "partial-" + target.getName());
                // Keep only current download; cache contains no user data.
                File[] files = dir.listFiles();
                if (files != null) for (File f : files) if (!f.equals(target) && f.isFile()) f.delete();
                HttpURLConnection c = open(r.url);
                try (InputStream in = c.getInputStream(); OutputStream out = new BufferedOutputStream(new FileOutputStream(part))) {
                    byte[] buf = new byte[65536]; int n; long total = 0;
                    while ((n = in.read(buf)) != -1) {
                        if (Thread.currentThread().isInterrupted() || (total += n) > r.size) throw new IOException("size");
                        out.write(buf, 0, n);
                    }
                    if (total != r.size) throw new IOException("size");
                } finally { c.disconnect(); }
                if (!verified(part, r)) throw new IOException("firma o integridad");
                if (target.exists() && !target.delete()) throw new IOException("cache");
                if (!part.renameTo(target)) throw new IOException("cache");
                ui(() -> { busy = false; ready = r; readyFile = target; presentReady(); });
            } catch (Exception e) {
                if (part != null) part.delete();
                ui(() -> { busy = false; dismissedBuild = r.code; toast("No se pudo descargar o verificar la actualización. No se instaló nada. Reintenta desde Ajustes."); });
            }
        });
    }
    private void presentReady() {
        Release r = ready;
        if (!visible() || r == null || dismissedBuild == r.code || busy) return;
        showDialog(new AlertDialog.Builder(activity).setTitle("Actualización lista")
                .setMessage("CopiPlanner " + r.version + " se descargó y verificó. Android actualizará la aplicación sin desinstalarla. Antes de continuar, comprueba que tus datos estén sincronizados. Si estabas registrando una caminata, vuelve a activar el registro después de actualizar.")
                .setNegativeButton("Más tarde", (d, w) -> dismissedBuild = r.code)
                .setOnCancelListener(d -> dismissedBuild = r.code)
                .setPositiveButton("Actualizar", (d, w) -> installReady()));
    }
    private void installReady() {
        if (!visible() || readyFile == null || ready == null || !readyFile.isFile()) return;
        try {
            if (!activity.getPackageManager().canRequestPackageInstalls()) {
                awaitingPermission = true;
                activity.startActivity(new Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES,
                        Uri.parse("package:" + activity.getPackageName())));
                return;
            }
            Uri uri = FileProvider.getUriForFile(activity, activity.getPackageName() + ".updates", readyFile);
            Intent install = new Intent(Intent.ACTION_VIEW).setDataAndType(uri, "application/vnd.android.package-archive")
                    .addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
            dismissedBuild = ready.code;
            activity.startActivity(install);
        } catch (Exception e) { awaitingPermission = false; toast("Android no pudo abrir el instalador. Reintenta desde Ajustes."); }
    }
    private File path(Release r) { return new File(dir, "CopiPlanner-" + r.code + ".apk"); }
    private Release fetchRelease(long installed) throws Exception {
        JSONObject rel;
        try { rel = readJson(API); }
        catch (FileNotFoundException e) { return null; }
        String tag = rel.optString("tag_name");
        long code = UpdatePolicy.buildFromTag(tag);
        if (code <= installed || rel.optBoolean("draft") || rel.optBoolean("prerelease")) return null;
        JSONArray assets = rel.optJSONArray("assets");
        if (assets == null) throw new IOException("assets");
        boolean hasMeta = false; long apkSize = -1;
        for (int i = 0; i < assets.length(); i++) {
            JSONObject a = assets.getJSONObject(i);
            String name = a.optString("name");
            if (UpdatePolicy.META.equals(name) && UpdatePolicy.asset(tag, name).equals(a.optString("browser_download_url"))) hasMeta = true;
            if (UpdatePolicy.APK.equals(name) && UpdatePolicy.asset(tag, name).equals(a.optString("browser_download_url"))) apkSize = a.optLong("size", -1);
        }
        if (!hasMeta || apkSize <= 0 || apkSize > UpdatePolicy.MAX_APK) throw new IOException("release assets");
        JSONObject meta = readJson(UpdatePolicy.asset(tag, UpdatePolicy.META));
        long versionCode = meta.optLong("versionCode", -1), size = meta.optLong("size", -1);
        String sha = meta.optString("sha256"), version = meta.optString("versionName");
        if (!activity.getPackageName().equals(meta.optString("packageName")) ||
                !UpdatePolicy.validMeta(code, versionCode, size, sha, version) || size != apkSize)
            throw new IOException("manifest");
        return new Release(code, size, version, sha, UpdatePolicy.asset(tag, UpdatePolicy.APK));
    }
    private JSONObject readJson(String url) throws Exception {
        HttpURLConnection c = open(url);
        try (InputStream in = c.getInputStream(); ByteArrayOutputStream out = new ByteArrayOutputStream()) {
            byte[] buf = new byte[8192]; int n;
            while ((n = in.read(buf)) != -1) {
                if (out.size() + n > JSON_LIMIT) throw new IOException("json");
                out.write(buf, 0, n);
            }
            return new JSONObject(new String(out.toByteArray(), StandardCharsets.UTF_8));
        } finally { c.disconnect(); }
    }
    private HttpURLConnection open(String url) throws IOException {
        for (int redirects = 0; redirects <= 5; redirects++) {
            if (!UpdatePolicy.validRedirect(url)) throw new IOException("redirect");
            HttpURLConnection c = (HttpURLConnection) new URL(url).openConnection();
            c.setConnectTimeout(15000); c.setReadTimeout(30000); c.setInstanceFollowRedirects(false);
            c.setRequestProperty("User-Agent", "CopiPlanner-Android-Updater");
            c.setRequestProperty("Accept", url.startsWith("https://api.github.com/") ? "application/vnd.github+json" : "*/*");
            int status = c.getResponseCode();
            if (status >= 200 && status < 300) return c;
            String location = c.getHeaderField("Location"); c.disconnect();
            if (status == 404) throw new FileNotFoundException("release");
            if (status >= 300 && status < 400 && location != null) {
                url = new URL(new URL(url), location).toString(); continue;
            }
            throw new IOException("HTTP " + status);
        }
        throw new IOException("redirects");
    }
    private int signatureFlags() { return Build.VERSION.SDK_INT >= 28 ? PackageManager.GET_SIGNING_CERTIFICATES : PackageManager.GET_SIGNATURES; }
    private long code(PackageInfo p) { return Build.VERSION.SDK_INT >= 28 ? p.getLongVersionCode() : p.versionCode; }
    private long installedVersion() throws Exception {
        return code(activity.getPackageManager().getPackageInfo(activity.getPackageName(), 0));
    }
    private Set<String> signatures(PackageInfo p) throws Exception {
        Signature[] sigs = Build.VERSION.SDK_INT >= 28 ?
                (p.signingInfo == null ? null : p.signingInfo.getApkContentsSigners()) : p.signatures;
        Set<String> result = new HashSet<>();
        if (sigs != null) for (Signature s : sigs) result.add(hex(MessageDigest.getInstance("SHA-256").digest(s.toByteArray())));
        return result;
    }
    private static String hex(byte[] bytes) {
        StringBuilder s = new StringBuilder();
        for (byte b : bytes) s.append(Character.forDigit((b & 255) / 16, 16)).append(Character.forDigit(b & 15, 16));
        return s.toString();
    }
    private boolean verified(File f, Release r) {
        try {
            if (f.length() != r.size) return false;
            MessageDigest digest = MessageDigest.getInstance("SHA-256");
            try (InputStream in = new BufferedInputStream(new FileInputStream(f))) {
                byte[] buf = new byte[65536]; int n;
                while ((n = in.read(buf)) != -1) digest.update(buf, 0, n);
            }
            if (!r.sha.equals(hex(digest.digest()))) return false;
            PackageManager pm = activity.getPackageManager();
            PackageInfo installed = pm.getPackageInfo(activity.getPackageName(), signatureFlags());
            PackageInfo candidate = pm.getPackageArchiveInfo(f.getAbsolutePath(), signatureFlags());
            if (candidate == null || !activity.getPackageName().equals(candidate.packageName) ||
                    code(candidate) != r.code || code(candidate) <= code(installed)) return false;
            Set<String> current = signatures(installed);
            return !current.isEmpty() && current.equals(signatures(candidate));
        } catch (Exception ignored) { return false; }
    }
}
