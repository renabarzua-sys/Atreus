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
    private ActivityStore(Context c){super(c,"copi_activity_v1.db",null,1);
        SharedPreferences p=c.getSharedPreferences("copi_device",Context.MODE_PRIVATE);String id=p.getString("id",null);
        if(id==null){id=UUID.randomUUID().toString();p.edit().putString("id",id).commit();}device=id;
    }
    String device(){return device;}
    @Override public void onCreate(SQLiteDatabase db){db.execSQL("CREATE TABLE daily(owner TEXT NOT NULL,day TEXT NOT NULL,body TEXT NOT NULL,revision INTEGER NOT NULL DEFAULT 1,dirty INTEGER NOT NULL DEFAULT 1, PRIMARY KEY(owner,day))");}
    @Override public void onUpgrade(SQLiteDatabase db,int a,int b){}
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
            ContentValues v=new ContentValues();v.put("body",body.toString());v.put("dirty",1);
            try(Cursor c=db.query("daily",new String[]{"revision"},"owner=? AND day=?",new String[]{owner,day},null,null,null)){
                if(c.moveToFirst()){v.put("revision",c.getLong(0)+1);db.update("daily",v,"owner=? AND day=?",new String[]{owner,day});}
                else{v.put("owner",owner);v.put("day",day);v.put("revision",1);db.insertOrThrow("daily",null,v);}
            }db.setTransactionSuccessful();
        }finally{db.endTransaction();}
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
