package cl.copiplanner.mobile;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;

/** Resume only an explicitly enabled account. Boot starts steps, never location. */
public final class TrackingReceiver extends BroadcastReceiver {
    @Override public void onReceive(Context context,Intent intent){
        if(intent==null)return;
        String action=intent.getAction();
        if(!Intent.ACTION_BOOT_COMPLETED.equals(action)&&!Intent.ACTION_MY_PACKAGE_REPLACED.equals(action))return;
        String owner=new AuthVault(context).owner();
        if(!TrackingPreference.ready(context,owner))return;
        try{context.startForegroundService(new Intent(context,TrackingService.class).setAction(TrackingService.RESUME));}
        catch(RuntimeException ignored){/* Resume when the user next opens CopiPlanner. */}
    }
}
