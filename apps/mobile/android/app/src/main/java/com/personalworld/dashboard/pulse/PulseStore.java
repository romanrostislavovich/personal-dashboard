package com.personalworld.dashboard.pulse;

import android.content.Context;
import android.content.SharedPreferences;

/**
 * The live pulse's settings and state, on the phone only: whether it is on, the band it found
 * (its Bluetooth address, so the next start connects without a scan), the alarm's threshold the
 * server told last (the alarm works without a network), and the latest reading for the card.
 */
public class PulseStore {

    /** PULSE_ALARM_DEFAULT of the contracts. */
    public static final int DEFAULT_THRESHOLD = 170;

    private final SharedPreferences prefs;

    public PulseStore(Context context) {
        prefs = context.getSharedPreferences("pulse", Context.MODE_PRIVATE);
    }

    public boolean enabled() {
        return prefs.getBoolean("enabled", false);
    }

    public void setEnabled(boolean enabled) {
        prefs.edit().putBoolean("enabled", enabled).apply();
    }

    public String address() {
        return prefs.getString("address", "");
    }

    public String deviceName() {
        return prefs.getString("name", "");
    }

    public void setDevice(String address, String name) {
        prefs.edit().putString("address", address).putString("name", name == null ? "" : name).apply();
    }

    /** Another band: the next start looks for one again. */
    public void forgetDevice() {
        prefs.edit().remove("address").remove("name").apply();
    }

    public int threshold() {
        return prefs.getInt("threshold", DEFAULT_THRESHOLD);
    }

    public void setThreshold(int threshold) {
        prefs.edit().putInt("threshold", threshold).apply();
    }

    /** `off`, `searching`, `connecting`, `connected`, `lost`. */
    public String state() {
        return prefs.getString("state", "off");
    }

    public void setState(String state) {
        prefs.edit().putString("state", state).apply();
    }

    public int lastBpm() {
        return prefs.getInt("bpm", 0);
    }

    public long lastAt() {
        return prefs.getLong("at", 0);
    }

    public void setLast(int bpm, long at) {
        prefs.edit().putInt("bpm", bpm).putLong("at", at).apply();
    }

    public String error() {
        return prefs.getString("error", "");
    }

    public void setError(String error) {
        prefs.edit().putString("error", error == null ? "" : error).apply();
    }
}
