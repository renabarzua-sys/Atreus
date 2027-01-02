package cl.copiplanner.mobile;

/** Hardware counter is cumulative. Baseline/reset/replay never manufactures steps. */
final class StepDelta {
    private StepDelta(){}
    static int delta(long previousBoot,long previousCount,long previousElapsed,long boot,long count,long elapsed){
        if(previousBoot!=boot||previousCount<0||count<previousCount||elapsed<previousElapsed)return 0;
        long difference=count-previousCount;
        // A repeated snapshot is harmless; guard against corrupted extreme jumps.
        return (int)Math.min(100000L,Math.max(0L,difference));
    }
    static boolean stale(long previousBoot,long previousElapsed,long boot,long elapsed){
        return previousBoot==boot&&elapsed<previousElapsed;
    }
}
