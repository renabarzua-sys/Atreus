package cl.copiplanner.mobile;

/** Diagnostic count only. Never writes to ActivityStore or adds to daily totals. */
final class StepProbe {
    final String owner;
    final boolean detector;
    private final long startNs;
    private long lastNs=-1,baseline=-1;
    private int count=0,lastDelta=0;
    StepProbe(String owner,boolean detector,long startNs){this.owner=owner;this.detector=detector;this.startNs=startNs;}
    boolean ready(){return detector||baseline>=0;}
    int count(){return count;}
    int lastDelta(){return lastDelta;}
    boolean detectorEvent(long ns){
        if(!detector||ns<startNs||ns<=lastNs)return false;
        lastNs=ns;lastDelta=1;if(count<Integer.MAX_VALUE)count++;
        return true;
    }
    boolean counterEvent(long raw,long ns){
        if(detector||raw<0||ns<startNs||ns<=lastNs)return false;
        lastNs=ns;
        if(baseline<0||raw<baseline){baseline=raw;lastDelta=0;return true;}
        long delta=raw-baseline;baseline=raw;
        lastDelta=(int)Math.min(Integer.MAX_VALUE,delta);
        count=(int)Math.min(Integer.MAX_VALUE,(long)count+lastDelta);
        return delta>0;
    }
}
