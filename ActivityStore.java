package cl.copiplanner.mobile;
import android.content.*;
import android.database.Cursor;
import android.database.sqlite.*;
import org.json.*;
import java.util.*;
import java.time.*;
import java.time.format.DateTimeFormatter;

/** Durable, private, per-account daily snapshots. No destructive migrations. */
final class ActivityStore extends SQLiteOpenHelper {
    private static ActivityStore instance;
    static synchronized ActivityStore get(Context c){if(instance==null)instance=new ActivityStore(c.getApplicationContext());return instance;}
    private final String device;
    private ActivityStore(Context c){super(c,"copi_activity_v1.db",null,2);
        SharedPreferences p=c.getSharedPreferences("copi_device",Context.MODE_PRIVATE);String id=p.getString("id",null);
        if(id==null){id=UUID.randomUUID().toString();p.edit().putString("id",id).commit();}device=id;
    }
    String device(){return device;}
    @Override public void onCreate(SQLiteDatabase db){db.execSQL("CREATE TABLE daily(owner TEXT NOT NULL,day TEXT NOT NULL,body TEXT NOT NULL,revision INTEGER NOT NULL DEFAULT 1,dirty INTEGER NOT NULL DEFAULT 1, PRIMARY KEY(owner,day))");createCounterTable(db);}
    @Override public void onUpgrade(SQLiteDatabase db,int a,int b){if(a<2)createCounterTable(db);}
    private void createCounterTable(SQLiteDatabase db){db.execSQL("CREATE TABLE IF NOT EXISTS step_checkpoint(owner TEXT PRIMARY KEY,boot INTEGER NOT NULL,counter INTEGER NOT NULL,elapsed INTEGER NOT NULL)");}
    synchronized void clearCounter(String owner){if(owner!=null&&!owner.isEmpty())getWritableDatabase().delete("step_checkpoint","owner=?",new String[]{owner});}
    // Persist counter baseline and steps in one transaction, avoiding double counts
    // after a process restart or a crash between two writes.
    synchronized int recordCounter(String owner,String day,long boot,long count,long elapsed){
        SQLiteDatabase sql=getWritableDatabase();sql.beginTransaction();
        try{
            long oldBoot=Long.MIN_VALUE,oldCount=-1,oldElapsed=-1;
            try(Cursor c=sql.query("step_checkpoint",new String[]{"boot","counter","elapsed"},"owner=?",new String[]{owner},null,null,null)){
                if(c.moveToFirst()){oldBoot=c.getLong(0);oldCount=c.getLong(1);oldElapsed=c.getLong(2);}
            }
            if(StepDelta.stale(oldBoot,oldElapsed,boot,elapsed)){sql.setTransactionSuccessful();return 0;}
            int delta=StepDelta.delta(oldBoot,oldCount,oldElapsed,boot,count,elapsed);
            if(delta>0){JSONObject row=read(owner,day);row.put("steps",Math.min(1_000_000,row.optInt("steps")+delta));writeRow(sql,owner,day,row);}
            ContentValues baseline=new ContentValues();baseline.put("owner",owner);baseline.put("boot",boot);baseline.put("counter",count);baseline.put("elapsed",elapsed);
            if(sql.insertWithOnConflict("step_checkpoint",null,baseline,SQLiteDatabase.CONFLICT_REPLACE)<0)throw new IllegalStateException("No se guardó el contador");
            sql.setTransactionSuccessful();return delta;
        }catch(JSONException e){throw new IllegalStateException(e);}finally{sql.endTransaction();}
    }
    static String day(long timestamp){return Instant.ofEpochMilli(timestamp).atZone(ZoneId.of("America/Santiago")).toLocalDate().toString();}
    static JSONObject blank(){try{return new JSONObject().put("steps",0).put("gpsMeters",0).put("gpsSteps",0).put("walks",new JSONArray()).put("stride",0.70);}catch(JSONException e){throw new IllegalStateException(e);}}
    synchronized JSONObject read(String owner,String day){
        try(Cursor c=getReadableDatabase().query("daily",new String[]{"body"},"owner=? AND day=?",new String[]{owner,day},null,null,null)){
            if(c.moveToFirst())return new JSONObject(c.getString(0));
        }catch(JSONException e){throw new IllegalStateException(e);}return blank();
    }
    synchronized void write(String owner,String day,JSONObject body){
        SQLiteDatabase db=getWritableDatabase();db.beginTransaction();
        try{
            writeRow(db,owner,day,body);db.setTransactionSuccessful();
        }finally{db.endTransaction();}
    }
    private void writeRow(SQLiteDatabase db,String owner,String day,JSONObject body){
        ContentValues v=new ContentValues();v.put("body",body.toString());v.put("dirty",1);
        try(Cursor c=db.query("daily",new String[]{"revision"},"owner=? AND day=?",new String[]{owner,day},null,null,null)){
            if(c.moveToFirst()){v.put("revision",c.getLong(0)+1);db.update("daily",v,"owner=? AND day=?",new String[]{owner,day});}
            else{v.put("owner",owner);v.put("day",day);v.put("revision",1);db.insertOrThrow("daily",null,v);}
        }
    }
    static final class Row { final String day;final JSONObject data;final long revision; Row(String d,JSONObject data,long rev){day=d;this.data=data;revision=rev;} }
    synchronized List<Row> pending(String owner,int max){
        ArrayList<Row> out=new ArrayList<>();
        try(Cursor c=getReadableDatabase().query("daily",new String[]{"day","body","revision"},"owner=? AND dirty=1",new String[]{owner},null,null,"day DESC",String.valueOf(max))){
            while(c.moveToNext())out.add(new Row(c.getString(0),new JSONObject(c.getString(1)),c.getLong(2)));
        }catch(JSONException e){throw new IllegalStateException(e);}return out;
    }
    synchronized void acknowledge(String owner,Row row){
        ContentValues v=new ContentValues();v.put("dirty",0);getWritableDatabase().update("daily",v,"owner=? AND day=? AND revision=?",new String[]{owner,row.day,String.valueOf(row.revision)});
    }
    synchronized String rows(String owner,String first,String last){
        JSONArray out=new JSONArray();
        try(Cursor c=getReadableDatabase().query("daily",new String[]{"day","body","dirty"},"owner=? AND day>=? AND day<=?",new String[]{owner,first,last},null,null,"day DESC","120")){
            while(c.moveToNext())out.put(new JSONObject().put("device_id",device).put("day",c.getString(0)).put("data",new JSONObject(c.getString(1))).put("local",true).put("pending",c.getInt(2)==1));
        }catch(JSONException e){throw new IllegalStateException(e);}return out.toString();
    }
}
