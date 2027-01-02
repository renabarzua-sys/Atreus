package cl.copiplanner.mobile;

import java.net.URI;
import java.util.Locale;

/** Format and network allowlist shared with tests. No user-controlled install URLs. */
final class UpdatePolicy {
    static final String REPO = "renabarzua-sys/Atreus";
    static final String TAG_PREFIX = "copiplanner-android-";
    static final String APK = "CopiPlanner.apk";
    static final String META = "copiplanner-update.json";
    static final long MAX_APK = 200L * 1024 * 1024;

    static long buildFromTag(String tag) {
        if (tag == null || !tag.matches("copiplanner-android-[0-9]{1,9}")) return -1;
        try { return Long.parseLong(tag.substring(TAG_PREFIX.length())); }
        catch (NumberFormatException e) { return -1; }
    }
    static String asset(String tag, String name) {
        if (buildFromTag(tag) < 0 || !(APK.equals(name) || META.equals(name)))
            throw new IllegalArgumentException("Invalid release asset");
        return "https://github.com/" + REPO + "/releases/download/" + tag + "/" + name;
    }
    static boolean validRedirect(String value) {
        try {
            URI uri = URI.create(value);
            String host = uri.getHost();
            if (!"https".equals(uri.getScheme()) || uri.getUserInfo() != null ||
                    uri.getFragment() != null || (uri.getPort() != -1 && uri.getPort() != 443)
                    || host == null) return false;
            switch (host.toLowerCase(Locale.ROOT)) {
                case "api.github.com":
                case "github.com":
                case "release-assets.githubusercontent.com":
                case "objects.githubusercontent.com":
                case "github-releases.githubusercontent.com":
                    return true;
                default: return false;
            }
        } catch (Exception ignored) { return false; }
    }
    static boolean validMeta(long tagCode, long versionCode, long size, String digest, String version) {
        return tagCode > 0 && tagCode == versionCode && size > 0 && size <= MAX_APK &&
                digest != null && digest.matches("[a-f0-9]{64}") &&
                version != null && version.matches("[0-9]+\\.[0-9]+\\.[0-9]+(?:[-+][A-Za-z0-9.-]+)?") &&
                version.length() <= 40;
    }
}
