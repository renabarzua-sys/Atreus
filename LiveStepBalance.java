package cl.copiplanner.mobile;

import java.util.ArrayDeque;

/** A display-only overlay of real detector events not yet covered by the
 * cumulative sensor's event-time watermark. Never writes or syncs steps. */
final class LiveStepBalance {
    static final int MAX_PENDING=8192;
    private static final class Pulse {
        final long ns;
        final String day;
        Pulse(long ns,String day){this.ns=ns;this.day=day;}
    }
    private final long startedNs;
    private final ArrayDeque<Pulse> waiting=new ArrayDeque<>();
    private long confirmedThrough=-1,lastDetector=-1;
    LiveStepBalance(long startedNs){this.startedNs=startedNs;}
    boolean detector(long ns,String day){
        if(day==null||ns<startedNs||ns<=lastDetector)return false;
        lastDetector=ns;
        if(ns<=confirmedThrough)return false; // already covered by cumulative sensor
        if(waiting.size()>=MAX_PENDING)waiting.removeFirst();
        waiting.addLast(new Pulse(ns,day));return true;
    }
    void counterCommitted(long ns){
        if(ns<=confirmedThrough)return;
        confirmedThrough=ns;
        while(!waiting.isEmpty()&&waiting.peekFirst().ns<=confirmedThrough)waiting.removeFirst();
    }
    int pending(String day){
        int n=0;
        for(Pulse p:waiting)if(p.day.equals(day))n++;
        return n;
    }
    int displayed(int confirmed,String day){
        return (int)Math.min(1_000_000L,Math.max(0L,(long)confirmed)+pending(day));
    }
}
