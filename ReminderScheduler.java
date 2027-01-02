package cl.copiplanner.mobile;

import android.Manifest;
import android.app.AlarmManager;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.PackageManager;
import android.os.Build;
import org.json.JSONArray;
import org.json.JSONObject;
import java.util.HashMap;
import java.util.HashSet;
import java.util.Iterator;
import java.util.Map;
import java.util.Set;

/** Only one inexact system alarm is needed for the next pending calendar reminder. */
final class ReminderScheduler {
    static final String CHANNEL = "copi_calendar_reminders_v1";
    static final String ACTION = "cl.copiplanner.mobile.CALENDAR_REMINDER";
    private static final String PREFS = "copi_calendar_reminders_v1";
    private static final int ALARM_REQUEST = 8801;
    private static final int NOTIFICATION_ID = 8802;
    private static final long MAX_EPOCH = 8_000_000_000_000L;
    private ReminderScheduler() {}

    private static SharedPreferences prefs(Context c) { return c.getApplicationContext().getSharedPreferences(PREFS,Context.MODE_PRIVATE); }
    private static NotificationManager manager(Context c) { return c.getSystemService(NotificationManager.class); }
    private static JSONArray array(String text) { try{return new JSONArray(text);}catch(Exception ignored){return new JSONArray();} }
    private static JSONObject object(String text) { try{return new JSONObject(text);}catch(Exception ignored){return new JSONObject();} }
    private static String activeOwner(Context c) { String id=new AuthVault(c).owner();return id.isEmpty()?"guest":id; }
    private static PendingIntent alarmIntent(Context c) {
        Intent intent=new Intent(c,ReminderReceiver.class).setAction(ACTION);
        return PendingIntent.getBroadcast(c,ALARM_REQUEST,intent,PendingIntent.FLAG_UPDATE_CURRENT|PendingIntent.FLAG_IMMUTABLE);
    }
    static void ensureChannel(Context c) {
        NotificationManager n=manager(c);
        if(n!=null){
            NotificationChannel channel=new NotificationChannel(CHANNEL,"Recordatorios del calendario",NotificationManager.IMPORTANCE_HIGH);
            channel.setDescription("Avisos elegidos por ti para tus actividades.");
            channel.setLockscreenVisibility(Notification.VISIBILITY_PRIVATE);
            n.createNotificationChannel(channel);
        }
    }
    static boolean allowed(Context c) {
        if(Build.VERSION.SDK_INT>=33&&c.checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS)!=PackageManager.PERMISSION_GRANTED)return false;
        NotificationManager n=manager(c);if(n==null||!n.areNotificationsEnabled())return false;
        NotificationChannel ch=n.getNotificationChannel(CHANNEL);
        return ch==null||ch.getImportance()!=NotificationManager.IMPORTANCE_NONE;
    }
    private static void cancelAlarm(Context c) {
        AlarmManager am=c.getSystemService(AlarmManager.class);
        if(am!=null)am.cancel(alarmIntent(c));
    }
    private static void cancelNotice(Context c,String id) {
        NotificationManager n=manager(c);if(n!=null)n.cancel("calendar:"+id,NOTIFICATION_ID);
    }
    static synchronized void clear(Context c) {
        SharedPreferences p=prefs(c);
        JSONArray old=array(p.getString("rows","[]"));
        for(int i=0;i<old.length();i++){JSONObject row=old.optJSONObject(i);if(row!=null)cancelNotice(c,row.optString("id"));}
        p.edit().clear().commit();cancelAlarm(c);
    }
    static synchronized boolean replace(Context c,String owner,String raw) {
        if(owner==null||!owner.equals(activeOwner(c))||raw==null||raw.length()>4_000_000)return false;
        try {
            JSONArray incoming=new JSONArray(raw);
            if(incoming.length()>5000)return false;
            long now=System.currentTimeMillis();
            SharedPreferences p=prefs(c);
            String previousOwner=p.getString("owner","");
            JSONArray old=array(p.getString("rows","[]"));
            JSONObject prior=object(p.getString("delivered","{}"));
            JSONArray next=new JSONArray();JSONObject delivered=new JSONObject();Set<String> seen=new HashSet<>();
            Map<String,Long> times=new HashMap<>();
            for(int i=0;i<incoming.length();i++){
                JSONObject row=incoming.getJSONObject(i);
                String id=row.getString("id"),title=row.getString("title"),message=row.getString("message"),date=row.getString("date"),time=row.optString("time","");
                long at=row.getLong("at"),expires=row.getLong("expires");
                if(!id.matches("[A-Za-z0-9_-]{1,100}")||!seen.add(id)||title.isEmpty()||title.length()>250||message.length()>240||!date.matches("\\d{4}-\\d{2}-\\d{2}")||!time.matches("([01]\\d|2[0-3]):[0-5]\\d|")||at<0||expires<=at||expires>MAX_EPOCH)return false;
                if(expires<=now)continue;
                JSONObject clean=new JSONObject().put("id",id).put("title",title).put("message",message).put("date",date).put("time",time).put("at",at).put("expires",expires);
                next.put(clean);times.put(id,at);
                if(owner.equals(previousOwner)&&prior.optLong(id,-1)==at)delivered.put(id,at);
            }
            // Persist before rescheduling; changes to account or date cancel old notices.
            if(!p.edit().putString("owner",owner).putString("rows",next.toString()).putString("delivered",delivered.toString()).commit())return false;
            for(int i=0;i<old.length();i++){
                JSONObject row=old.optJSONObject(i);if(row==null)continue;
                String id=row.optString("id");Long nextTime=times.get(id);
                if(!owner.equals(previousOwner)||nextTime==null||nextTime.longValue()!=row.optLong("at",-1))cancelNotice(c,id);
            }
            schedule(c);
            return true;
        }catch(Exception ignored){return false;}
    }
    static synchronized void schedule(Context c) {
        ensureChannel(c);
        SharedPreferences p=prefs(c);
        String owner=p.getString("owner","");
        if(owner.isEmpty()||!owner.equals(activeOwner(c))){if(!owner.isEmpty())clear(c);else cancelAlarm(c);return;}
        if(!allowed(c)){cancelAlarm(c);return;}
        JSONArray rows=array(p.getString("rows","[]"));
        JSONObject delivered=object(p.getString("delivered","{}"));
        long now=System.currentTimeMillis(),next=Long.MAX_VALUE;
        for(int i=0;i<rows.length();i++){
            JSONObject row=rows.optJSONObject(i);if(row==null)continue;
            long at=row.optLong("at",0),expires=row.optLong("expires",0);
            if(at<=0||expires<=now||delivered.optLong(row.optString("id"),-1)==at)continue;
            next=Math.min(next,at);
        }
        cancelAlarm(c);
        if(next!=Long.MAX_VALUE){
            AlarmManager am=c.getSystemService(AlarmManager.class);
            if(am!=null)try{am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP,Math.max(now+1000L,next),alarmIntent(c));}catch(RuntimeException ignored){}
        }
    }
    static synchronized void fire(Context c) {
        ensureChannel(c);
        SharedPreferences p=prefs(c);
        String owner=p.getString("owner","");
        if(owner.isEmpty()||!owner.equals(activeOwner(c))||!allowed(c)){schedule(c);return;}
        JSONArray rows=array(p.getString("rows","[]"));
        JSONObject delivered=object(p.getString("delivered","{}"));
        long now=System.currentTimeMillis();NotificationManager n=manager(c);
        if(n==null)return;
        for(int i=0;i<rows.length();i++){
            JSONObject row=rows.optJSONObject(i);if(row==null)continue;
            String id=row.optString("id");long at=row.optLong("at",0);
            if(at<=0||at>now||row.optLong("expires",0)<=now||delivered.optLong(id,-1)==at)continue;
            try {
                Intent launch=new Intent(c,MainActivity.class).addFlags(Intent.FLAG_ACTIVITY_CLEAR_TOP|Intent.FLAG_ACTIVITY_SINGLE_TOP);
                PendingIntent tap=PendingIntent.getActivity(c,ALARM_REQUEST,launch,PendingIntent.FLAG_UPDATE_CURRENT|PendingIntent.FLAG_IMMUTABLE);
                String day=row.optString("date"),time=row.optString("time"),message=row.optString("message");
                String detail=message+"\nActividad: "+day.substring(8,10)+"/"+day.substring(5,7)+"/"+day.substring(0,4)+(time.isEmpty()?"":" · "+time);
                Notification notification=new Notification.Builder(c,CHANNEL).setSmallIcon(R.drawable.ic_copi)
                    .setContentTitle(row.optString("title")).setContentText(message)
                    .setStyle(new Notification.BigTextStyle().bigText(detail)).setContentIntent(tap)
                    .setCategory(Notification.CATEGORY_REMINDER).setAutoCancel(true).setVisibility(Notification.VISIBILITY_PRIVATE).build();
                n.notify("calendar:"+id,NOTIFICATION_ID,notification);
                delivered.put(id,at);
                p.edit().putString("delivered",delivered.toString()).commit();
            }catch(Exception ignored){}
        }
        schedule(c);
    }
}
