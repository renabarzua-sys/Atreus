package cl.copiplanner.mobile;
import android.content.Context;
import org.json.*;
import java.time.Instant;
import java.util.*;
import java.util.concurrent.*;

/** Sync uses an independent row, never overwrites planner_state. */
final class ActivitySync {
    private static final ExecutorService EXEC=Executors.newSingleThreadExecutor();
    private static boolean queued=false;
    static volatile String status="Local · pendiente";
    static synchronized void queue(Context context,String owner){
        if(owner==null||owner.isEmpty()||queued)return;
        queued=true;Context c=context.getApplicationContext();
        EXEC.execute(()->{
            try{
                AuthVault vault=new AuthVault(c);ActivityStore db=ActivityStore.get(c);
                if(!owner.equals(vault.owner()))return;
                List<ActivityStore.Row> rows=db.pending(owner,12);
                if(rows.isEmpty()){status="Sin cambios pendientes";return;}
                JSONObject auth=vault.session(owner);
                for(ActivityStore.Row row:rows){
                    if(!owner.equals(vault.owner()))return;
                    JSONObject body=new JSONObject().put("user_id",owner).put("device_id",db.device()).put("day",row.day).put("data",row.data).put("updated_at",Instant.now().toString());
                    AuthVault.http(auth.getString("url"),auth.getString("api"),auth.getString("access"),
                        "/rest/v1/copi_activity_daily?on_conflict=user_id,device_id,day","POST",body.toString(),"resolution=merge-duplicates,return=minimal");
                    db.acknowledge(owner,row);
                }
                status="Actividad sincronizada";
            }catch(AuthVault.HttpError e){status=e.status==404?"Falta activar la tabla de actividad en Supabase":"Sincronización pendiente (HTTP "+e.status+")";}
            catch(Exception e){status="Sin conexión o sesión pendiente · datos conservados";}
            finally{synchronized(ActivitySync.class){queued=false;}}
        });
    }
}
