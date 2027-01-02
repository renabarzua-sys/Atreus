package cl.copiplanner.mobile;

import android.Manifest;
import android.content.Context;
import android.content.SharedPreferences;
import android.content.pm.PackageManager;
import android.hardware.Sensor;
import android.hardware.SensorManager;
import android.os.Build;

/** Private opt-in for continuous steps. GPS is independently optional. */
final class TrackingPreference {
    private TrackingPreference(){}
    private static SharedPreferences prefs(Context c){return c.getApplicationContext().getSharedPreferences("copi_tracking_optin_v2",Context.MODE_PRIVATE);}
    static boolean enabled(Context c,String owner){return owner!=null&&!owner.isEmpty()&&owner.equals(prefs(c).getString("owner",""));}
    static boolean gps(Context c,String owner){return enabled(c,owner)&&prefs(c).getBoolean("gps",false);}
    static boolean enable(Context c,String owner,boolean gps){
        if(owner==null||owner.isEmpty())return false;
        try{if(!enabled(c,owner))ActivityStore.get(c).clearCounter(owner);}catch(RuntimeException e){return false;}
        return prefs(c).edit().putString("owner",owner).putBoolean("gps",gps).commit();
    }
    static void disable(Context c,String owner){if(enabled(c,owner)){prefs(c).edit().clear().commit();try{ActivityStore.get(c).clearCounter(owner);}catch(RuntimeException ignored){}}}
    static boolean granted(Context c,String p){return c.checkSelfPermission(p)==PackageManager.PERMISSION_GRANTED;}
    static boolean stepPermission(Context c){return Build.VERSION.SDK_INT<29||granted(c,Manifest.permission.ACTIVITY_RECOGNITION);}
    static boolean noticePermission(Context c){
        android.app.NotificationManager n=c.getSystemService(android.app.NotificationManager.class);
        if(n==null||!n.areNotificationsEnabled()||(Build.VERSION.SDK_INT>=33&&!granted(c,Manifest.permission.POST_NOTIFICATIONS)))return false;
        android.app.NotificationChannel channel=n.getNotificationChannel("copi_tracking");
        return channel==null||channel.getImportance()!=android.app.NotificationManager.IMPORTANCE_NONE;
    }
    static boolean hasSensor(Context c){
        SensorManager s=c.getSystemService(SensorManager.class);
        return s!=null&&(s.getDefaultSensor(Sensor.TYPE_STEP_COUNTER,true)!=null||s.getDefaultSensor(Sensor.TYPE_STEP_COUNTER)!=null||s.getDefaultSensor(Sensor.TYPE_STEP_DETECTOR,true)!=null||s.getDefaultSensor(Sensor.TYPE_STEP_DETECTOR)!=null);
    }
    static boolean ready(Context c,String owner){return enabled(c,owner)&&stepPermission(c)&&noticePermission(c)&&hasSensor(c);}
}
