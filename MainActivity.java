package cl.copiplanner.mobile;

import android.Manifest;
import android.app.*;
import android.content.*;
import android.content.pm.PackageManager;
import android.net.Uri;
import android.os.*;
import android.webkit.*;
import android.view.View;
import android.view.Window;
import android.view.WindowInsets;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsCompat;
import androidx.core.view.WindowInsetsControllerCompat;
import android.graphics.Insets;
import android.widget.Toast;
import androidx.webkit.WebViewAssetLoader;
import java.util.*;
import java.io.*;
import java.nio.charset.StandardCharsets;
import org.json.*;

public final class MainActivity extends Activity {
    private static final String ORIGIN="https://appassets.androidplatform.net", HOME=ORIGIN+"/assets/index.html";
    private static final int PERMISSIONS=41, PICK_FILE=42, SAVE_BACKUP=43, REMINDER_PERMISSION=44;
    private volatile boolean immersive=false;
    private volatile String immersiveRequest="ready";
    private boolean visible=false,pendingTrackingGps=false;
    private StepProbeDialog stepProbeDialog;
    private final Runnable liveStepObserver=this::notifyLiveStepChanged;
    private void notifyLiveStepChanged(){if(visible&&web!=null)web.evaluateJavascript("window.copiLiveStepsChanged && window.copiLiveStepsChanged()",null);}
    private NativeUpdater updater;private WebView web;private AuthVault auth;private ActivityStore activity;private ValueCallback<Uri[]> chooser;private String backup;
    @Override public void onCreate(Bundle b){
        super.onCreate(b);auth=new AuthVault(this);activity=ActivityStore.get(this);updater=new NativeUpdater(this);
        // Android 15 edge-to-edge: keep the app clear of system bars.
        if(Build.VERSION.SDK_INT>=30)getWindow().setDecorFitsSystemWindows(false);
        web=new WebView(this);web.setBackgroundColor(0xff142a27);setContentView(web);
        immersive=getPreferences(MODE_PRIVATE).getBoolean("immersive",false);
        if(Build.VERSION.SDK_INT>=30)web.setOnApplyWindowInsetsListener((v,i)->{
            Insets bars=i.getInsets(WindowInsets.Type.systemBars());
            Insets cutout=i.getInsetsIgnoringVisibility(WindowInsets.Type.displayCutout());
            Insets ime=i.getInsets(WindowInsets.Type.ime());
            v.setPadding(Math.max(bars.left,cutout.left),Math.max(bars.top,cutout.top),Math.max(bars.right,cutout.right),Math.max(Math.max(bars.bottom,cutout.bottom),ime.bottom));
            return i;
        });
        applyImmersive();
        WebSettings s=web.getSettings();s.setJavaScriptEnabled(true);s.setDomStorageEnabled(true);s.setAllowFileAccess(false);s.setAllowContentAccess(true);s.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);s.setMediaPlaybackRequiresUserGesture(true);s.setSupportMultipleWindows(false);
        s.setAllowFileAccessFromFileURLs(false);s.setAllowUniversalAccessFromFileURLs(false);
        WebView.setWebContentsDebuggingEnabled(false);
        final WebViewAssetLoader loader=new WebViewAssetLoader.Builder().addPathHandler("/assets/",new WebViewAssetLoader.AssetsPathHandler(this)).build();
        web.addJavascriptInterface(new Bridge(),"CopiNative");
        web.setWebViewClient(new WebViewClient(){
            @Override public void onPageFinished(WebView view,String url){super.onPageFinished(view,url);notifyFullscreen();}
            @Override public WebResourceResponse shouldInterceptRequest(WebView view,WebResourceRequest req){
                Uri u=req.getUrl();if("https".equals(u.getScheme())&&"appassets.androidplatform.net".equals(u.getHost())&&u.getPath()!=null&&u.getPath().matches("/assets/exercise-videos/[a-z0-9-]+\\.mp4")){
                    WebResourceResponse r=videoResponse(u.getPath().substring("/assets/".length()),req.getRequestHeaders().get("Range"));if(r!=null)return r;
                }
                return loader.shouldInterceptRequest(u);
            }
            @Override public boolean shouldOverrideUrlLoading(WebView view,WebResourceRequest request){
                Uri u=request.getUrl(); if("https".equals(u.getScheme())&&"appassets.androidplatform.net".equals(u.getHost())&&u.getPath()!=null&&u.getPath().startsWith("/assets/"))return false;
                if(request.isForMainFrame()&&"https".equals(u.getScheme())){try{startActivity(new Intent(Intent.ACTION_VIEW,u));}catch(Exception ignored){}}
                return true;
            }
        });
        web.setWebChromeClient(new WebChromeClient(){
            @Override public boolean onShowFileChooser(WebView v,ValueCallback<Uri[]> cb,FileChooserParams p){
                if(chooser!=null)chooser.onReceiveValue(null);chooser=cb;
                try{
                    String[] types=p.getAcceptTypes();boolean any=types==null||types.length==0;
                    if(types!=null)for(String type:types)if(type==null||type.trim().isEmpty()||"*/*".equals(type.trim()))any=true;
                    if(any){
                        // CSV providers use different MIME types; allow a user-selected document
                        // and validate its actual content in the Hevy importer.
                        Intent open=new Intent(Intent.ACTION_OPEN_DOCUMENT);
                        open.addCategory(Intent.CATEGORY_OPENABLE);
                        open.setType("*/*");
                        open.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
                        open.putExtra(Intent.EXTRA_ALLOW_MULTIPLE,p.getMode()==WebChromeClient.FileChooserParams.MODE_OPEN_MULTIPLE);
                        try{startActivityForResult(open,PICK_FILE);return true;}catch(ActivityNotFoundException ignored){}
                    }
                    startActivityForResult(p.createIntent(),PICK_FILE);return true;
                }catch(Exception e){chooser=null;cb.onReceiveValue(null);return false;}
            }
            @Override public void onGeolocationPermissionsShowPrompt(String origin,GeolocationPermissions.Callback cb){cb.invoke(origin,false,false);}
            @Override public void onPermissionRequest(PermissionRequest r){r.deny();}
        });
        web.loadUrl(HOME);
    }
    private WebResourceResponse videoResponse(String path,String range){
        try{
            android.content.res.AssetFileDescriptor afd=getAssets().openFd(path);long length=afd.getLength(),start=0,end=length-1;boolean partial=false;
            if(range!=null&&range.matches("bytes=\\d+-\\d*")){String[] pair=range.substring(6).split("-",2);start=Long.parseLong(pair[0]);if(pair.length>1&&!pair[1].isEmpty())end=Math.min(end,Long.parseLong(pair[1]));partial=true;}
            if(start<0||start>end||start>=length){afd.close();return new WebResourceResponse("video/mp4",null,416,"Range Not Satisfiable",java.util.Collections.singletonMap("Content-Range","bytes */"+length),new ByteArrayInputStream(new byte[0]));}
            InputStream input=afd.createInputStream();long skip=start;while(skip>0){long n=input.skip(skip);if(n<=0){input.close();return null;}skip-=n;}
            long count=end-start+1;InputStream bounded=new FilterInputStream(input){long left=count;@Override public int read()throws IOException{if(left<=0)return -1;int n=super.read();if(n>=0)left--;return n;}@Override public int read(byte[] b,int o,int n)throws IOException{if(left<=0)return -1;int x=super.read(b,o,(int)Math.min(n,left));if(x>0)left-=x;return x;}};
            Map<String,String> h=new HashMap<>();h.put("Accept-Ranges","bytes");h.put("Content-Length",String.valueOf(count));if(partial)h.put("Content-Range","bytes "+start+"-"+end+"/"+length);
            return new WebResourceResponse("video/mp4",null,partial?206:200,partial?"Partial Content":"OK",h,bounded);
        }catch(Exception e){return null;}
    }
    private boolean granted(String p){return checkSelfPermission(p)==PackageManager.PERMISSION_GRANTED;}
    private void notifyFullscreen(){if(web!=null&&!isDestroyed())try{web.evaluateJavascript("window.copiNativeFullscreenChanged && window.copiNativeFullscreenChanged("+immersive+")",null);}catch(RuntimeException ignored){}}
    // Use the AndroidX controller with the actual window decor, not the WebView
    // Fullscreen API. It implements immersive system bars across API levels.
    private boolean applyImmersive(boolean enabled){
        Window window=getWindow();boolean accepted=false;
        try{
            WindowInsetsControllerCompat controls=WindowCompat.getInsetsController(window,window.getDecorView());
            if(controls!=null){
                controls.setSystemBarsBehavior(WindowInsetsControllerCompat.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
                if(enabled)controls.hide(WindowInsetsCompat.Type.systemBars());
                else controls.show(WindowInsetsCompat.Type.systemBars());
                accepted=true;
            }
        }catch(RuntimeException ignored){}
        // Older Android/vendor fallback if the controller is unavailable.
        if(!accepted)try{
            View decor=window.getDecorView();
            int flags=View.SYSTEM_UI_FLAG_FULLSCREEN|View.SYSTEM_UI_FLAG_HIDE_NAVIGATION|View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY;
            int previous=decor.getSystemUiVisibility();
            decor.setSystemUiVisibility(enabled?(previous|flags):(previous&~flags));
            accepted=true;
        }catch(RuntimeException ignored){}
        if(web!=null)web.requestApplyInsets();
        return accepted;
    }
    private void applyImmersive(){applyImmersive(immersive);}
    private void setImmersive(boolean enabled){
        if(isFinishing()||isDestroyed()){immersiveRequest="error";return;}
        boolean previous=immersive;
        try{
            if(!applyImmersive(enabled)){immersiveRequest="error";notifyFullscreen();return;}
            immersive=enabled;
            getPreferences(MODE_PRIVATE).edit().putBoolean("immersive",enabled).apply();
            immersiveRequest="ready";
        }catch(RuntimeException e){immersive=previous;immersiveRequest="error";applyImmersive();}
        notifyFullscreen();
    }
    @Override public void onWindowFocusChanged(boolean hasFocus){super.onWindowFocusChanged(hasFocus);if(hasFocus)applyImmersive();}
    private void askTracking(boolean forceGps){
        String owner=auth.owner();
        if(owner.isEmpty()){Toast.makeText(this,"Inicia sesión para guardar y sincronizar tus pasos.",Toast.LENGTH_LONG).show();return;}
        if(!TrackingPreference.hasSensor(this)){Toast.makeText(this,"Este teléfono no ofrece sensor de pasos compatible.",Toast.LENGTH_LONG).show();return;}
        if(forceGps&&TrackingPreference.enabled(this,owner)){
            new AlertDialog.Builder(this).setTitle("Mapas de caminatas").setMessage("Si permites ubicación precisa, CopiPlanner iniciará GPS al detectar una caminata y guardará tu ruta. Puedes continuar contando pasos sin GPS.")
                .setNegativeButton("Cancelar",null).setPositiveButton("Activar GPS",(d,b)->requestTrackingPermissions(true)).show();return;
        }
        if(TrackingPreference.ready(this,owner)){resumeTracking();return;}
        new AlertDialog.Builder(this).setTitle("Tus pasos, automáticamente")
            .setMessage("Actívalo una sola vez. El teléfono contará pasos con su sensor y conservará los registros aunque bloquees la pantalla. El servicio muestra una notificación y puedes pausarlo cuando quieras. Tras un reinicio se intentará reanudar el conteo. El GPS es opcional; se sincroniza únicamente con tu cuenta.")
            .setNegativeButton("Ahora no",null)
            .setNeutralButton("Solo pasos",(d,b)->requestTrackingPermissions(false))
            .setPositiveButton("Pasos y mapas",(d,b)->requestTrackingPermissions(true)).show();
    }
    private void requestTrackingPermissions(boolean gps){
        pendingTrackingGps=gps;
        ArrayList<String> p=new ArrayList<>();
        if(Build.VERSION.SDK_INT>=29&&!granted(Manifest.permission.ACTIVITY_RECOGNITION))p.add(Manifest.permission.ACTIVITY_RECOGNITION);
        if(gps&&!granted(Manifest.permission.ACCESS_FINE_LOCATION)){p.add(Manifest.permission.ACCESS_FINE_LOCATION);p.add(Manifest.permission.ACCESS_COARSE_LOCATION);}
        if(Build.VERSION.SDK_INT>=33&&!granted(Manifest.permission.POST_NOTIFICATIONS))p.add(Manifest.permission.POST_NOTIFICATIONS);
        if(p.isEmpty())enableTracking();else requestPermissions(p.toArray(new String[0]),PERMISSIONS);
    }
    @Override public void onRequestPermissionsResult(int r,String[] permissions,int[] results){
        super.onRequestPermissionsResult(r,permissions,results);
        if(r==PERMISSIONS)enableTracking();
        if(r==REMINDER_PERMISSION)ReminderScheduler.schedule(this);
    }
    private void enableTracking(){
        String owner=auth.owner();
        if(!TrackingPreference.stepPermission(this)||!TrackingPreference.noticePermission(this)){
            new AlertDialog.Builder(this).setTitle("Permisos necesarios").setMessage("Permite Actividad física y Notificaciones en Ajustes de Android para mantener el registro visible.")
                .setNegativeButton("Cerrar",null).setPositiveButton("Abrir ajustes",(d,b)->{
                    try{startActivity(new Intent(android.provider.Settings.ACTION_APPLICATION_DETAILS_SETTINGS,Uri.parse("package:"+getPackageName())));}catch(Exception ignored){}
                }).show();return;
        }
        if(!TrackingPreference.enable(this,owner,pendingTrackingGps)){Toast.makeText(this,"No se pudo guardar la configuración.",Toast.LENGTH_SHORT).show();return;}
        if(pendingTrackingGps&&!granted(Manifest.permission.ACCESS_FINE_LOCATION))Toast.makeText(this,"Pasos activados. El GPS necesita ubicación precisa.",Toast.LENGTH_LONG).show();
        resumeTracking();
    }
    private void resumeTracking(){
        if(auth==null||!TrackingPreference.ready(this,auth.owner()))return;
        // The visible Activity may add location to a health-only service after reboot.
        try{startForegroundService(new Intent(this,TrackingService.class).setAction(TrackingService.START));}
        catch(RuntimeException e){Toast.makeText(this,"Android no pudo activar el registro. Reabre la app para reintentar.",Toast.LENGTH_SHORT).show();}
    }
    private void stopTracking(){
        if(auth!=null)TrackingPreference.disable(this,auth.owner());
        stopService(new Intent(this,TrackingService.class));
    }
    @Override protected void onResume(){super.onResume();visible=true;TrackingService.observeLive(liveStepObserver);applyImmersive();ReminderScheduler.schedule(this);
        if(auth!=null){ActivitySync.queue(this,auth.owner());if(web!=null)web.postDelayed(()->{if(visible)resumeTracking();},400);}
        if(web!=null)web.onResume();if(updater!=null)updater.resume();}
    @Override protected void onPause(){visible=false;TrackingService.removeLiveObserver(liveStepObserver);if(stepProbeDialog!=null){stepProbeDialog.close();stepProbeDialog=null;}if(updater!=null)updater.pause();if(web!=null)web.onPause();super.onPause();}
    @Override protected void onDestroy(){visible=false;TrackingService.removeLiveObserver(liveStepObserver);if(stepProbeDialog!=null){stepProbeDialog.close();stepProbeDialog=null;}if(updater!=null)updater.close();if(web!=null){web.removeJavascriptInterface("CopiNative");web.destroy();}super.onDestroy();}
    @Override public void onBackPressed(){
        if(web==null){super.onBackPressed();return;}
        web.evaluateJavascript("window.copiAndroidBack && window.copiAndroidBack()",result->{
            if("true".equals(result))return;
            if(immersive){setImmersive(false);return;}
            if(web.canGoBack())web.goBack();else super.onBackPressed();
        });
    }
    @Override protected void onActivityResult(int r,int result,Intent data){
        super.onActivityResult(r,result,data);
        if(r==PICK_FILE&&chooser!=null){chooser.onReceiveValue(WebChromeClient.FileChooserParams.parseResult(result,data));chooser=null;}
        if(r==SAVE_BACKUP){String content=backup;backup=null;if(result==RESULT_OK&&data!=null&&data.getData()!=null&&content!=null){try(OutputStream out=getContentResolver().openOutputStream(data.getData(),"w")){if(out==null)throw new IOException();out.write(content.getBytes(StandardCharsets.UTF_8));Toast.makeText(this,"Respaldo guardado.",Toast.LENGTH_SHORT).show();}catch(Exception e){Toast.makeText(this,"No se pudo guardar el respaldo.",Toast.LENGTH_LONG).show();}}}
    }
    public final class Bridge{
        @JavascriptInterface public boolean isFullscreen(){return immersive;}
        @JavascriptInterface public void setFullscreen(boolean enabled){runOnUiThread(()->MainActivity.this.setImmersive(enabled));}
        // String-based bridge with an explicit asynchronous acknowledgement.
        @JavascriptInterface public String requestImmersiveMode(String mode){
            if(!"on".equals(mode)&&!"off".equals(mode))return "invalid";
            immersiveRequest="pending";
            runOnUiThread(()->MainActivity.this.setImmersive("on".equals(mode)));
            return "queued";
        }
        @JavascriptInterface public String immersiveModeState(){
            String result=immersiveRequest;
            return "ready".equals(result)?(immersive?"on":"off"):result;
        }
        @JavascriptInterface public boolean replaceReminders(String owner,String rows){return ReminderScheduler.replace(MainActivity.this,owner,rows);}
        @JavascriptInterface public boolean remindersAllowed(){return ReminderScheduler.allowed(MainActivity.this);}
        @JavascriptInterface public void requestReminderPermission(){runOnUiThread(()->{
            ReminderScheduler.ensureChannel(MainActivity.this);
            if(ReminderScheduler.allowed(MainActivity.this)){ReminderScheduler.schedule(MainActivity.this);return;}
            if(Build.VERSION.SDK_INT>=33&&!granted(Manifest.permission.POST_NOTIFICATIONS)){
                android.content.SharedPreferences p=getSharedPreferences("copi_reminder_permission",MODE_PRIVATE);
                if(!p.getBoolean("asked",false)||shouldShowRequestPermissionRationale(Manifest.permission.POST_NOTIFICATIONS)){
                    p.edit().putBoolean("asked",true).apply();requestPermissions(new String[]{Manifest.permission.POST_NOTIFICATIONS},REMINDER_PERMISSION);return;
                }
            }
            try{startActivity(new Intent(android.provider.Settings.ACTION_APP_NOTIFICATION_SETTINGS).putExtra(android.provider.Settings.EXTRA_APP_PACKAGE,getPackageName()));}
            catch(Exception e){Toast.makeText(MainActivity.this,"Activa las notificaciones desde Ajustes de Android.",Toast.LENGTH_LONG).show();}
        });}
        @JavascriptInterface public void checkForUpdates(){runOnUiThread(()->updater.check(true));}
        @JavascriptInterface public void updatePreferences(){runOnUiThread(()->updater.preferences());}
        @JavascriptInterface public String bindSession(String url,String api,String user,String access,String refresh,long expires){
            try{String previous=auth.owner();if(!previous.isEmpty()&&!previous.equals(user)){TrackingPreference.disable(MainActivity.this,previous);runOnUiThread(()->stopService(new Intent(MainActivity.this,TrackingService.class)));}
                auth.bind(url,api,user,access,refresh,expires);if(!previous.equals(user))ReminderScheduler.clear(MainActivity.this);ActivitySync.queue(MainActivity.this,user);return "ok";
            }catch(Exception e){return "No se pudo guardar la sesión nativa.";}
        }
        @JavascriptInterface public String accessToken(String user){try{return auth.session(user).getString("access");}catch(Exception e){return "";}}
        @JavascriptInterface public void signOut(){ReminderScheduler.clear(MainActivity.this);TrackingPreference.disable(MainActivity.this,auth.owner());auth.clear();runOnUiThread(()->stopService(new Intent(MainActivity.this,TrackingService.class)));}
        @JavascriptInterface public void startTracking(){runOnUiThread(()->askTracking(false));}
        @JavascriptInterface public void openStepTest(){runOnUiThread(()->{
            if(isFinishing()||isDestroyed()||!visible)return;
            if(stepProbeDialog!=null)stepProbeDialog.close();
            stepProbeDialog=new StepProbeDialog(MainActivity.this,auth.owner());stepProbeDialog.open();
        });}
        @JavascriptInterface public void enableGps(){runOnUiThread(()->askTracking(true));}
        @JavascriptInterface public void disableGps(){runOnUiThread(()->{
            String owner=auth.owner();if(TrackingPreference.enabled(MainActivity.this,owner)&&TrackingPreference.enable(MainActivity.this,owner,false))resumeTracking();
        });}
        @JavascriptInterface public void stopTracking(){runOnUiThread(()->MainActivity.this.stopTracking());}
        @JavascriptInterface public String liveSteps(){return TrackingService.liveJson(auth.owner());}
        @JavascriptInterface public String status(){
            try{return new JSONObject().put("running",TrackingService.running).put("gps",TrackingService.gpsRunning).put("detail",TrackingService.detail)
                .put("enabled",TrackingPreference.enabled(MainActivity.this,auth.owner())).put("gpsWanted",TrackingPreference.gps(MainActivity.this,auth.owner()))
                .put("gpsReady",TrackingService.gpsReady).put("sensor",TrackingService.sensorSource).put("sensorAvailable",TrackingPreference.hasSensor(MainActivity.this))
                .put("stepPermission",TrackingPreference.stepPermission(MainActivity.this)).put("notificationPermission",TrackingPreference.noticePermission(MainActivity.this))
                .put("sync",ActivitySync.status).put("owner",auth.owner()).put("device_id",activity.device()).put("location",granted(Manifest.permission.ACCESS_FINE_LOCATION)).toString();}
            catch(Exception e){return "{}";}
        }
        @JavascriptInterface public String rows(String owner,String from,String to){
            if(!owner.equals(auth.owner())||!from.matches("\\d{4}-\\d{2}-\\d{2}")||!to.matches("\\d{4}-\\d{2}-\\d{2}"))return "[]";
            return activity.rows(owner,from,to);
        }
        @JavascriptInterface public void syncActivity(){ActivitySync.queue(MainActivity.this,auth.owner());}
        @JavascriptInterface public void saveBackup(String content,String filename){
            if(content==null||content.length()>10_000_000)return;runOnUiThread(()->{backup=content;Intent i=new Intent(Intent.ACTION_CREATE_DOCUMENT).setType("application/json").addCategory(Intent.CATEGORY_OPENABLE).putExtra(Intent.EXTRA_TITLE,filename.replaceAll("[^a-zA-Z0-9_.-]","_"));startActivityForResult(i,SAVE_BACKUP);});
        }
    }
}
