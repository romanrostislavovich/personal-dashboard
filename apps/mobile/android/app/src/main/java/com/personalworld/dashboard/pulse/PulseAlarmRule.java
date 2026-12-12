package com.personalworld.dashboard.pulse;

/**
 * When the pulse is an alarm (docs/proposals/live-pulse.md): at or above the threshold for 12
 * seconds without a break — a single spike of the sensor is not one; once an episode — the next
 * only after the pulse fell 10 below the threshold. No Android in it: the rule alone.
 */
public final class PulseAlarmRule {

    /** PULSE_ALARM_HOLD_SECONDS of the contracts. */
    static final long HOLD_MS = 12_000;
    /** PULSE_ALARM_RESET_BPM of the contracts. */
    static final int RESET_BPM = 10;

    private long aboveSince;
    private boolean armed = true;

    /** A reading; `true` — the alarm is raised now. */
    public boolean onReading(int bpm, int threshold, long now) {
        if (bpm >= threshold) {
            if (aboveSince == 0) {
                aboveSince = now;
            }
            if (armed && now - aboveSince >= HOLD_MS) {
                armed = false;
                return true;
            }
            return false;
        }
        aboveSince = 0;
        if (bpm < threshold - RESET_BPM) {
            armed = true;
        }
        return false;
    }

    /** The band is out of reach: the time above starts again with the next reading. */
    public void onLost() {
        aboveSince = 0;
    }

    /** The alarm is on now: raised and the pulse not yet well below the threshold. */
    public boolean alarming() {
        return !armed;
    }
}
