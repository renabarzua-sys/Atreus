package cl.copiplanner.mobile;

import android.content.Context;
import android.content.SharedPreferences;
import android.security.keystore.KeyGenParameterSpec;
import android.security.keystore.KeyProperties;
import android.util.Base64;
import org.json.JSONObject;
import org.json.JSONArray;
import java.io.*;
import java.net.*;
import java.nio.charset.StandardCharsets;
import java.security.KeyStore;
import javax.crypto.Cipher;
import javax.crypto.KeyGenerator;
import javax.crypto.SecretKey;
import javax.crypto.spec.GCMParameterSpec;

/** The native service and WebView share ONE refresh authority, not two rotating sessions. */
final class AuthVault {
    private static final Object LOCK = new Object();
    private static final String ALIAS = "copiplanner_auth_v1";
    private final SharedPreferences prefs;
    private static volatile String activeOwner=null;
    AuthVault(Context context) { prefs=context.getApplicationContext().getSharedPreferences("copi_vault",Context.MODE_PRIVATE); }
    private SecretKey key() throws Exception {
        KeyStore ks=KeyStore.getInstance("AndroidKeyStore"); ks.load(null);
        if (!ks.containsAlias(ALIAS)) {
            KeyGenerator kg=KeyGenerator.getInstance(KeyProperties.KEY_ALGORITHM_AES,"AndroidKeyStore");
            kg.init(new KeyGenParameterSpec.Builder(ALIAS,KeyProperties.PURPOSE_ENCRYPT|KeyProperties.PURPOSE_DECRYPT)
                .setBlockModes(KeyProperties.BLOCK_MODE_GCM).setEncryptionPaddings(KeyProperties.ENCRYPTION_PADDING_NONE).build());
            kg.generateKey();
        }
        return (SecretKey)ks.getKey(ALIAS,null);
    }
    private JSONObject readLocked() throws Exception {
        String value=prefs.getString("sealed",null);
        if(value==null)return null;
        String[] pair=value.split(":",2);
        Cipher c=Cipher.getInstance("AES/GCM/NoPadding");
        c.init(Cipher.DECRYPT_MODE,key(),new GCMParameterSpec(128,Base64.decode(pair[0],Base64.NO_WRAP)));
        return new JSONObject(new String(c.doFinal(Base64.decode(pair[1],Base64.NO_WRAP)),StandardCharsets.UTF_8));
    }
    private void saveLocked(JSONObject obj) throws Exception {
        Cipher c=Cipher.getInstance("AES/GCM/NoPadding");c.init(Cipher.ENCRYPT_MODE,key());
        String value=Base64.encodeToString(c.getIV(),Base64.NO_WRAP)+":"+Base64.encodeToString(c.doFinal(obj.toString().getBytes(StandardCharsets.UTF_8)),Base64.NO_WRAP);
        if(!prefs.edit().putString("sealed",value).commit())throw new IOException("No se pudo guardar la sesión segura.");
    }
    private static boolean validUuid(String id){return id!=null&&id.matches("[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}");}
    static boolean validConfig(String url,String api){
        try { URI u=new URI(url);return "https".equals(u.getScheme())&&u.getHost()!=null&&u.getHost().matches("[a-z0-9-]+\\.supabase\\.co")&&u.getPort()==-1&&u.getUserInfo()==null&&(u.getPath()==null||u.getPath().isEmpty()||"/".equals(u.getPath()))&&u.getQuery()==null&&u.getFragment()==null&&api!=null&&api.length()<4096&&(api.startsWith("sb_publishable_")||isAnonJwt(api)); }
        catch(Exception ex){return false;}
    }
    private static boolean isAnonJwt(String api){
        try{String[] p=api.split("\\.");return p.length==3&&"anon".equals(new JSONObject(new String(Base64.decode(p[1],Base64.URL_SAFE|Base64.NO_WRAP),StandardCharsets.UTF_8)).optString("role"));}
        catch(Exception e){return false;}
    }
    void bind(String url,String api,String user,String access,String refresh,long expires) throws Exception {
        if(!validConfig(url,api)||!validUuid(user)||access==null||access.length()<20||access.length()>16000||refresh==null||refresh.isEmpty()||refresh.length()>16000)throw new IOException("Sesión inválida.");
        synchronized(LOCK){
            // Ignore an old WebView token if the native refresh manager already rotated it.
            // bind() is called only on successful sign-in; restores use hasOwner().
            JSONObject obj=new JSONObject().put("url",url.replaceAll("/$","")).put("api",api).put("owner",user).put("access",access).put("refresh",refresh).put("expires",expires);
            saveLocked(obj);activeOwner=user;
        }
    }
    String owner(){String cached=activeOwner;if(cached!=null)return cached;synchronized(LOCK){try{JSONObject a=readLocked();activeOwner=a==null?"":a.optString("owner");return activeOwner;}catch(Exception e){return "";}}}
    void clear(){synchronized(LOCK){prefs.edit().remove("sealed").commit();activeOwner="";}}
    JSONObject session(String owner) throws Exception {
        synchronized(LOCK){
            JSONObject a=readLocked();
            if(a==null||!owner.equals(a.optString("owner")))throw new IOException("Inicia sesión en CopiPlanner.");
            if(a.optLong("expires")>System.currentTimeMillis()/1000L+90)return a;
            JSONObject body=new JSONObject().put("refresh_token",a.getString("refresh"));
            JSONObject next=new JSONObject(http(a.getString("url"),a.getString("api"),null,"/auth/v1/token?grant_type=refresh_token","POST",body.toString(),null));
            JSONObject user=next.optJSONObject("user");
            if(user!=null&&!owner.equals(user.optString("id")))throw new IOException("La cuenta cambió.");
            a.put("access",next.getString("access_token")).put("refresh",next.getString("refresh_token")).put("expires",next.optLong("expires_at",System.currentTimeMillis()/1000L+next.optLong("expires_in",3600)));
            saveLocked(a);return a;
        }
    }
    static final class HttpError extends IOException { final int status; HttpError(int code){super("HTTP "+code);status=code;} }
    static String http(String base,String api,String token,String path,String method,String body,String prefer) throws Exception{
        // The only allowed destination is the explicitly configured Supabase project.
        if(!validConfig(base,api)||!path.startsWith("/"))throw new IOException("Destino inválido.");
        HttpURLConnection c=(HttpURLConnection)new URL(base+path).openConnection();
        c.setInstanceFollowRedirects(false);c.setConnectTimeout(12000);c.setReadTimeout(12000);c.setRequestMethod(method);
        c.setRequestProperty("apikey",api);c.setRequestProperty("Content-Type","application/json");
        if(token!=null)c.setRequestProperty("Authorization","Bearer "+token);
        if(prefer!=null)c.setRequestProperty("Prefer",prefer);
        try{
            if(body!=null){c.setDoOutput(true);byte[] bytes=body.getBytes(StandardCharsets.UTF_8);c.setFixedLengthStreamingMode(bytes.length);try(OutputStream out=c.getOutputStream()){out.write(bytes);}}
            int code=c.getResponseCode();if(code<200||code>=300)throw new HttpError(code);
            try(InputStream in=c.getInputStream();ByteArrayOutputStream out=new ByteArrayOutputStream()){
                byte[] buf=new byte[8192];int n;while((n=in.read(buf))!=-1){out.write(buf,0,n);if(out.size()>4_000_000)throw new IOException("Respuesta demasiado grande");}return out.toString(StandardCharsets.UTF_8.name());
            }
        }finally{c.disconnect();}
    }
}
