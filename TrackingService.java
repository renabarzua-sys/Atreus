package cl.copiplanner.mobile;

import android.Manifest;
import android.app.*;
import android.content.*;
import android.content.pm.PackageManager;
import android.content.pm.ServiceInfo;
import android.hardware.*;
import android.location.*;
import android.os.*;
import org.json.*;
import java.util.UUID;

/** Explicit opt-in, foreground fitness service with durable native step checkpoint. */
public final class TrackingService extends Service implements SensorEventListener, LocationListener {
    static volatile boolean running=false, gpsRunning=false, gpsReady=false;
    static volatile String sensorSource="";
    private static String serviceOwner="";
    private static boolean detectorActive=false;
    // A snapshot is immutable and published to the WebView bridge thread.
    private static final class LiveSnapshot {
        final String owner,day; final int confirmed,pending; final boolean individual;
        LiveSnapshot(String owner,String day,int confirmed,int pending,boolean individual){
            this.owner=owner;this.day=day;this.confirmed=confirmed;this.pending=pending;this.individual=individual;
        }
    }
    private static volatile LiveSnapshot liveSnapshot;
    private static Runnable liveObserver;
    static String liveJson(String owner){
        LiveSnapshot x=liveSnapshot;
        if(x==null||owner==null||!owner.equals(x.owner))return "null";
        try{return new JSONObject().put("owner",x.owner).put("day",x.day).put("confirmed",x.confirmed)
            .put("pending",x.pending).put("individual",x.individual).toString();}
        catch(JSONException ignored){return "null";}
    }
    // The Activity and sensor service both attach and publish on the main thread.
    static void observeLive(Runnable listener){liveObserver=listener;notifyLive();}
    static void removeLiveObserver(Runnable listener){if(liveObserver==listener)liveObserver=null;}
    private static void notifyLive(){if(liveObserver!=null)try{liveObserver.run();}catch(RuntimeException ignored){}}
    private LiveStepBalance liveBalance;
    private String liveDay="";
    private int liveConfirmed=0;
    private void publishLive(boolean refreshConfirmed){
        if(!running||!owner.equals(serviceOwner))return;
        String day=ActivityStore.day(System.currentTimeMillis());
        try{
            if(refreshConfirmed||!day.equals(liveDay)){
                liveConfirmed=db.read(owner,day).optInt("steps");
                liveDay=day;
            }
            int pending=useCounter&&detectorRegistered&&liveBalance!=null?liveBalance.pending(day):0;
            LiveSnapshot previous=liveSnapshot;
            if(previous!=null&&previous.owner.equals(owner)&&previous.day.equals(day)&&previous.confirmed==liveConfirmed&&previous.pending==pending&&previous.individual==detectorRegistered)return;
            liveSnapshot=new LiveSnapshot(owner,day,liveConfirmed,pending,detectorRegistered);notifyLive();
        }catch(RuntimeException ignored){/* Existing confirmed storage is not changed. */}
    }
    private static StepProbe activeProbe;
    private static Runnable probeChanged;
    // Called only on the Android main thread. Identity prevents a stale dialog
    // from ending another probe, and ownership prevents cross-account reads.
    static StepProbe beginProbe(String owner,long ns,Runnable changed){
        if(!running||owner==null||!owner.equals(serviceOwner))return null;
        activeProbe=new StepProbe(owner,detectorActive,ns);probeChanged=changed;return activeProbe;
    }
    static boolean probeIsActive(StepProbe p){return running&&p!=null&&activeProbe==p&&p.owner.equals(serviceOwner);}
    static void endProbe(StepProbe p){if(activeProbe==p){activeProbe=null;probeChanged=null;}}
    private static void notifyProbe(){if(probeChanged!=null)try{probeChanged.run();}catch(RuntimeException ignored){}}
    private static void closeProbe(){notifyProbe();activeProbe=null;probeChanged=null;}
    static volatile String detail="Registro automático detenido";
    static final String STOP="cl.copiplanner.mobile.STOP", START="cl.copiplanner.mobile.START", RESUME="cl.copiplanner.mobile.RESUME";
    static final int NOTIFICATION=914, CHANNEL_VERSION=1;
    private final Handler handler=new Handler(Looper.getMainLooper());
    private SensorManager sensors;private LocationManager locations;private ActivityStore db;
    private String owner="", activeDay="";private boolean useCounter=false,detectorRegistered=false,locationAllowed=false,initialized=false;
    private long bootMarker,lastStepElapsed=0,motionStart=0,lastFixTime=0,lastFixElapsed=0,lastFixStepTotal=0,lastDetectorElapsed=0,lastDetectorEventNs=-1;
    private int recentSteps=0;
    private Location lastFix;
    private JSONObject activeRoute; private JSONArray activeSegment;
    private double routeDistance=0;private long routeSeconds=0;private int pointCount=0;
    private final Runnable tick=new Runnable(){@Override public void run(){
        if(!running)return;
        if(!owner.equals(new AuthVault(TrackingService.this).owner())||!TrackingPreference.ready(TrackingService.this,owner)){stopSelf();return;}
        if(gpsRunning&&SystemClock.elapsedRealtime()-lastStepElapsed>100_000L)stopGps();
        publishLive(true);ActivitySync.queue(TrackingService.this,owner);refreshNotification();handler.postDelayed(this,30_000L);
    }};
    @Override public IBinder onBind(Intent i){return null;}
    @Override public void onCreate(){super.onCreate();db=ActivityStore.get(this);sensors=(SensorManager)getSystemService(SENSOR_SERVICE);locations=(LocationManager)getSystemService(LOCATION_SERVICE);}
    private boolean granted(String p){return checkSelfPermission(p)==PackageManager.PERMISSION_GRANTED;}
    private boolean promote(boolean withLocation){
        try{
            int type=0;
            if(Build.VERSION.SDK_INT>=34)type|=ServiceInfo.FOREGROUND_SERVICE_TYPE_HEALTH;
            if(Build.VERSION.SDK_INT>=29&&withLocation)type|=ServiceInfo.FOREGROUND_SERVICE_TYPE_LOCATION;
            if(Build.VERSION.SDK_INT>=29)startForeground(NOTIFICATION,notification(),type);
            else startForeground(NOTIFICATION,notification());
            return true;
        }catch(RuntimeException e){return false;}
    }
    private boolean canUseGps(boolean opened){
        // Location is upgraded only from a visible activity. Boot/sticky restart
        // intentionally starts health-only, avoiding while-in-use restrictions.
        return opened&&TrackingPreference.gps(this,owner)&&granted(Manifest.permission.ACCESS_FINE_LOCATION)
            &&locations!=null&&locations.isProviderEnabled(LocationManager.GPS_PROVIDER);
    }
    private void setDetail(){
        gpsReady=locationAllowed;
        detail=gpsRunning?"Caminata detectada · GPS en curso":locationAllowed?"Pasos activos · GPS al caminar":
          TrackingPreference.gps(this,owner)?"Pasos activos · abre la app para recuperar GPS":"Pasos activos · solo sensor";
    }
    @Override public int onStartCommand(Intent intent,int flags,int startId){
        String currentOwner=new AuthVault(this).owner();
        if(intent!=null&&STOP.equals(intent.getAction())){
            TrackingPreference.disable(this,currentOwner);stopSelf();return START_NOT_STICKY;
        }
        if(!TrackingPreference.ready(this,currentOwner)){
            detail="Registro en pausa · revisa permisos o activa los pasos.";stopSelf();return START_NOT_STICKY;
        }
        boolean opened=intent!=null&&START.equals(intent.getAction());
        if(running){
            if(!owner.equals(currentOwner)){stopSelf();return START_NOT_STICKY;}
            if(!TrackingPreference.gps(this,owner)){stopGps();locationAllowed=false;promote(false);setDetail();}
            else if(!locationAllowed&&canUseGps(opened)&&promote(true)){locationAllowed=true;setDetail();}
            refreshNotification();return START_STICKY;
        }
        owner=currentOwner;
        Sensor counter=sensors.getDefaultSensor(Sensor.TYPE_STEP_COUNTER,true);
        if(counter==null)counter=sensors.getDefaultSensor(Sensor.TYPE_STEP_COUNTER);
        Sensor detector=sensors.getDefaultSensor(Sensor.TYPE_STEP_DETECTOR,true);
        if(detector==null)detector=sensors.getDefaultSensor(Sensor.TYPE_STEP_DETECTOR);
        if(counter==null&&detector==null){detail="Este teléfono no expone sensor de pasos.";stopSelf();return START_NOT_STICKY;}
        locationAllowed=canUseGps(opened);
        createChannel();
        if(!promote(locationAllowed)){
            locationAllowed=false;
            if(!promote(false)){detail="Android impidió iniciar el servicio. Reabre la app.";stopSelf();return START_NOT_STICKY;}
        }
        // BOOT_COUNT changes across restarts. If unavailable, use a new session
        // marker rather than risk interpreting a reset as a step increment.
        int boot=android.provider.Settings.Global.getInt(getContentResolver(),android.provider.Settings.Global.BOOT_COUNT,-1);
        bootMarker=boot>=0?boot:-(SystemClock.elapsedRealtime()+1L);
        running=true;activeDay=ActivityStore.day(System.currentTimeMillis());liveBalance=new LiveStepBalance(SystemClock.elapsedRealtimeNanos());
        if(counter!=null)useCounter=sensors.registerListener(this,counter,SensorManager.SENSOR_DELAY_NORMAL,0);
        detectorRegistered=detector!=null&&sensors.registerListener(this,detector,SensorManager.SENSOR_DELAY_NORMAL,0);
        if(!useCounter&&!detectorRegistered){detail="No se pudo activar el sensor de pasos.";stopSelf();return START_NOT_STICKY;}
        sensorSource=useCounter?"counter":"detector";serviceOwner=owner;detectorActive=detectorRegistered;
        if(!useCounter)db.clearCounter(owner);
        initialized=true;setDetail();publishLive(true);handler.post(tick);refreshNotification();return START_STICKY;
    }
    @Override public void onSensorChanged(SensorEvent e){
        if(!running||!TrackingPreference.enabled(this,owner)||!owner.equals(new AuthVault(this).owner()))return;
        int type=e.sensor.getType(),delta=0;
        long now=SystemClock.elapsedRealtime(),eventElapsed=e.timestamp/1_000_000L;
        long wall=System.currentTimeMillis()-Math.max(0,now-eventElapsed);
        boolean recent=now-eventElapsed<=20_000L;
        try{
            String day=ActivityStore.day(wall);
            if(type==Sensor.TYPE_STEP_COUNTER&&useCounter){
                if(e.values.length==0||!Float.isFinite(e.values[0])||e.values[0]<0)return;
                long current=Math.round((double)e.values[0]);
                if(activeProbe!=null&&activeProbe.owner.equals(owner))activeProbe.counterEvent(current,e.timestamp);
                delta=db.recordCounter(owner,day,bootMarker,current,eventElapsed);
                // Reconcile ONLY after the SQLite counter transaction succeeds.
                if(liveBalance!=null)liveBalance.counterCommitted(e.timestamp);
                publishLive(true);
                // Detector events are used as timely GPS triggers only, not
                // counted again. If detector is quiet, the counter can trigger GPS.
                if(recent&&delta>0&&(!detectorRegistered||now-lastDetectorElapsed>15_000L))motion(Math.min(delta,20));
            }else if(type==Sensor.TYPE_STEP_DETECTOR){
                if(!detectorRegistered||e.values.length==0||!Float.isFinite(e.values[0])||e.values[0]<=0||e.timestamp<=lastDetectorEventNs)return;
                lastDetectorEventNs=e.timestamp;
                if(activeProbe!=null&&activeProbe.owner.equals(owner))activeProbe.detectorEvent(e.timestamp);
                if(recent){lastDetectorElapsed=now;motion(1);}
                if(!useCounter){
                    JSONObject row=db.read(owner,day);row.put("steps",Math.min(1_000_000,row.optInt("steps")+1));db.write(owner,day,row);
                    publishLive(true);
                }else if(liveBalance!=null&&liveBalance.detector(e.timestamp,day)){
                    // Display the pulse immediately, but only the cumulative
                    // sensor commits it to the durable daily total.
                    publishLive(false);
                }
            }
        }catch(Exception ex){detail="No se pudo guardar la actividad; los registros previos se conservan.";}
        finally{if(activeProbe!=null&&activeProbe.owner.equals(owner))notifyProbe();}
    }
    private void motion(int steps){
        long now=SystemClock.elapsedRealtime();
        if(now-motionStart>25_000L){motionStart=now;recentSteps=0;}
        recentSteps=Math.min(10000,recentSteps+steps);lastStepElapsed=now;
        if(recentSteps>=4&&!gpsRunning&&locationAllowed)startGps();
    }
    private void startGps(){
        if(!locationAllowed||!TrackingPreference.gps(this,owner)||!granted(Manifest.permission.ACCESS_FINE_LOCATION))return;
        try{locations.requestLocationUpdates(LocationManager.GPS_PROVIDER,3000L,3f,this,Looper.getMainLooper());gpsRunning=true;lastFix=null;activeRoute=null;pointCount=0;detail="Caminata detectada · GPS en curso";refreshNotification();}
        catch(Exception e){detail="Pasos activos · GPS no disponible";gpsRunning=false;}
    }
    private void stopGps(){
        if(locations!=null)try{locations.removeUpdates(this);}catch(Exception ignored){}
        gpsRunning=false;lastFix=null;activeRoute=null;activeSegment=null;pointCount=0;recentSteps=0;
        if(running)setDetail();
        ActivitySync.queue(this,owner);
    }
    private JSONObject point(Location l) throws JSONException {return new JSONObject().put("lat",Math.round(l.getLatitude()*1e6)/1e6).put("lon",Math.round(l.getLongitude()*1e6)/1e6).put("t",l.getTime());}
    private void newRoute(Location fix,String day,int steps)throws JSONException{
        activeDay=day;routeDistance=0;routeSeconds=0;pointCount=1;
        activeSegment=new JSONArray().put(point(fix));
        activeRoute=new JSONObject().put("id","native-"+UUID.randomUUID()).put("started",fix.getTime()).put("seconds",0).put("meters",0).put("segments",new JSONArray().put(activeSegment));
        lastFix=new Location(fix);lastFixTime=fix.getTime();lastFixElapsed=fix.getElapsedRealtimeNanos()/1_000_000L;lastFixStepTotal=steps;
    }
    @Override public void onLocationChanged(Location l){
        if(!running||!gpsRunning||!TrackingPreference.gps(this,owner)||!owner.equals(new AuthVault(this).owner())||SystemClock.elapsedRealtime()-lastStepElapsed>45_000L)return;
        if(!l.hasAccuracy()||l.getAccuracy()>35||Math.abs(l.getLatitude())>85||Math.abs(l.getLongitude())>180||SystemClock.elapsedRealtime()-l.getElapsedRealtimeNanos()/1_000_000L>30_000L)return;
        if(l.hasSpeed()&&l.getSpeed()>5.5f)return; // do not mistake vehicle motion for a walk
        String day=ActivityStore.day(l.getTime());
        try{
            JSONObject row=db.read(owner,day);int steps=row.optInt("steps");long elapsed=l.getElapsedRealtimeNanos()/1_000_000L;
            if(lastFix==null||!day.equals(activeDay)||activeRoute==null||pointCount>=750){newRoute(l,day,steps);return;}
            long dt=elapsed-lastFixElapsed;double meters=lastFix.distanceTo(l);
            if(dt>90_000L){activeSegment=new JSONArray().put(point(l));activeRoute.getJSONArray("segments").put(activeSegment);pointCount++;lastFix=new Location(l);lastFixTime=l.getTime();lastFixElapsed=elapsed;lastFixStepTotal=steps;return;}
            int stepDiff=Math.max(0,steps-(int)lastFixStepTotal);
            if(dt<1500||stepDiff==0||meters<Math.max(5,Math.min(12,l.getAccuracy()*.45))||meters/(dt/1000.0)>4.5)return;
            // Require plausible steps per segment, rejecting drift/vehicles.
            if(meters>stepDiff*2.5+12)return;
            JSONArray routes=row.optJSONArray("walks");if(routes==null)routes=new JSONArray();int found=-1;
            for(int i=0;i<routes.length();i++){JSONObject x=routes.optJSONObject(i);if(x!=null&&activeRoute.optString("id").equals(x.optString("id"))){found=i;break;}}
            if(found<0&&routes.length()>=100){detail="Límite de recorridos de hoy · continúa el contador de pasos";stopGps();return;}
            activeSegment.put(point(l));pointCount++;routeDistance+=meters;routeSeconds+=Math.max(1,Math.round(dt/1000.0));
            activeRoute.put("meters",Math.round(routeDistance)).put("seconds",routeSeconds);
            if(found>=0)routes.put(found,activeRoute);else routes.put(activeRoute);
            row.put("walks",routes).put("gpsMeters",row.optDouble("gpsMeters",0)+meters).put("gpsSteps",Math.min(steps,row.optInt("gpsSteps")+stepDiff));
            db.write(owner,day,row);lastFix=new Location(l);lastFixTime=l.getTime();lastFixElapsed=elapsed;lastFixStepTotal=steps;
        }catch(Exception e){detail="No se pudo guardar un punto GPS; los registros anteriores se conservan.";}
    }
    @Override public void onProviderDisabled(String p){if(LocationManager.GPS_PROVIDER.equals(p)){stopGps();locationAllowed=false;setDetail();}}
    @Override public void onProviderEnabled(String p){}
    @Override public void onStatusChanged(String p,int status,Bundle extras){}
    @Override public void onAccuracyChanged(Sensor s,int accuracy){}
    private void createChannel(){NotificationManager nm=getSystemService(NotificationManager.class);NotificationChannel channel=new NotificationChannel("copi_tracking","Actividad CopiPlanner",NotificationManager.IMPORTANCE_LOW);channel.setDescription("Registro de pasos y caminatas activo");nm.createNotificationChannel(channel);}
    private Notification notification(){
        Intent open=new Intent(this,MainActivity.class).addFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP);
        PendingIntent pi=PendingIntent.getActivity(this,0,open,PendingIntent.FLAG_IMMUTABLE|PendingIntent.FLAG_UPDATE_CURRENT);
        PendingIntent stop=PendingIntent.getService(this,1,new Intent(this,TrackingService.class).setAction(STOP),PendingIntent.FLAG_IMMUTABLE|PendingIntent.FLAG_UPDATE_CURRENT);
        int steps=0;try{if(!owner.isEmpty())steps=db.read(owner,ActivityStore.day(System.currentTimeMillis())).optInt("steps");}catch(Exception ignored){}
        return new Notification.Builder(this,"copi_tracking").setSmallIcon(R.drawable.ic_copi).setContentTitle("CopiPlanner · "+steps+" pasos").setContentText(gpsRunning?"GPS de caminata activo":"Contando pasos automáticamente").setContentIntent(pi).setOngoing(true).setOnlyAlertOnce(true).addAction(new Notification.Action.Builder(null,"Detener",stop).build()).build();
    }
    private void refreshNotification(){if(running)try{getSystemService(NotificationManager.class).notify(NOTIFICATION,notification());}catch(Exception ignored){}}
    @Override public void onDestroy(){
        running=false;gpsReady=false;sensorSource="";detectorActive=false;serviceOwner="";liveSnapshot=null;notifyLive();closeProbe();handler.removeCallbacksAndMessages(null);if(sensors!=null)sensors.unregisterListener(this);stopGps();
        if(initialized)detail=TrackingPreference.enabled(this,owner)?"Registro en pausa · se reanudará cuando Android lo permita":"Registro automático detenido";initialized=false;stopForeground(STOP_FOREGROUND_REMOVE);ActivitySync.queue(this,owner);super.onDestroy();
    }
}
