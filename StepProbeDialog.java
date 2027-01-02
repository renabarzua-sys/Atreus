package cl.copiplanner.mobile;

import android.app.Activity;
import android.app.AlertDialog;
import android.graphics.Typeface;
import android.os.SystemClock;
import android.view.Gravity;
import android.view.WindowManager;
import android.widget.LinearLayout;
import android.widget.TextView;
import android.widget.ScrollView;
import android.widget.Toast;
import java.text.NumberFormat;
import java.util.Locale;

/** Foreground inspection of actual sensor events, independent of daily persistence. */
final class StepProbeDialog {
    private final Activity activity;
    private final String owner;
    private AlertDialog dialog;
    private StepProbe probe;
    private TextView number,source,message,last,daily;
    private final NumberFormat format=NumberFormat.getIntegerInstance(new Locale("es","CL"));

    StepProbeDialog(Activity activity,String owner){this.activity=activity;this.owner=owner;}
    private int dp(int value){return Math.round(value*activity.getResources().getDisplayMetrics().density);}
    private TextView text(String value,float size,boolean strong){
        TextView t=new TextView(activity);t.setText(value);t.setTextSize(size);
        t.setGravity(Gravity.CENTER);
        if(strong)t.setTypeface(Typeface.DEFAULT,Typeface.BOLD);
        return t;
    }
    private void add(LinearLayout box,TextView t,int gap){
        LinearLayout.LayoutParams p=new LinearLayout.LayoutParams(-1,-2);
        p.topMargin=dp(gap);box.addView(t,p);
    }
    void open(){
        if(!TrackingService.running||owner==null||owner.isEmpty()){
            Toast.makeText(activity,"Primero activa el registro de pasos en Movimiento.",Toast.LENGTH_LONG).show();return;
        }
        if(dialog!=null&&dialog.isShowing())return;
        LinearLayout box=new LinearLayout(activity);box.setOrientation(LinearLayout.VERTICAL);
        box.setPadding(dp(22),dp(8),dp(22),dp(12));
        source=text("",13,true);number=text("0",68,true);number.setTextColor(0xff8de2bb);
        TextView label=text("Pasos de esta prueba",14,false);
        last=text("Esperando el primer paso",14,true);
        message=text("",13,false);daily=text("",13,false);
        add(box,source,5);add(box,number,7);add(box,label,0);add(box,last,13);
        add(box,message,13);add(box,daily,14);
        ScrollView scroll=new ScrollView(activity);scroll.setFillViewport(false);scroll.addView(box);
        dialog=new AlertDialog.Builder(activity).setTitle("Comprobar pasos en vivo")
            .setView(scroll).setNeutralButton("Reiniciar",null)
            .setPositiveButton("Cerrar",(d,w)->{}).create();
        dialog.setOnDismissListener(d->{detach();dialog=null;});
        dialog.show();
        if(dialog.getWindow()!=null)dialog.getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        dialog.getButton(AlertDialog.BUTTON_NEUTRAL).setOnClickListener(v->reset());
        reset();
    }
    private void reset(){
        detach();
        probe=TrackingService.beginProbe(owner,SystemClock.elapsedRealtimeNanos(),this::paint);
        if(probe==null){source.setText("Registro detenido");number.setText("—");last.setText("Activa los pasos y vuelve a abrir la prueba.");message.setText("");daily.setText("");return;}
        paint();
    }
    private void paint(){
        if(dialog==null||!dialog.isShowing()||probe==null)return;
        number.setText(format.format(probe.count()));
        if(!TrackingService.probeIsActive(probe)){
            source.setText("Registro detenido");last.setText("La prueba se detuvo.");message.setText("Reanuda el registro antes de comenzar otra prueba.");return;
        }
        source.setText(probe.detector?"Detector físico · un evento por paso":"Contador físico · lectura acumulada");
        if(probe.detector){
            last.setText(probe.count()==0?"Esperando el primer paso":"Última detección: +1 paso");
            message.setText("Camina 10 pasos a ritmo normal, contando tú también, y compara. El sensor puede tardar un instante en responder.");
        }else{
            last.setText(!probe.ready()?"Esperando la lectura inicial":probe.count()==0?"Lectura inicial recibida":"Último incremento: +"+format.format(probe.lastDelta()));
            message.setText(!probe.ready()?"Este teléfono no dispone de detección individual. Espera la primera lectura; si hace falta, da unos pasos para activarla. Después comienza a contar.":"Este teléfono entrega lecturas acumuladas. Camina 10 pasos y espera la actualización: puede llegar más de un paso juntos; no se simulan incrementos.");
        }
        try{
            int confirmed=ActivityStore.get(activity).read(owner,ActivityStore.day(System.currentTimeMillis())).optInt("steps");
            daily.setText("Total de hoy confirmado: "+format.format(confirmed)+"\nLa prueba no duplica tu registro.");
        }catch(RuntimeException e){daily.setText("No se pudo consultar el total diario.");}
    }
    private void detach(){if(probe!=null){TrackingService.endProbe(probe);probe=null;}}
    void close(){detach();if(dialog!=null)dialog.dismiss();}
}
