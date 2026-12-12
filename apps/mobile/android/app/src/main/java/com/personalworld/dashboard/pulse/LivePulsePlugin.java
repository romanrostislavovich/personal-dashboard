package com.personalworld.dashboard.pulse;

import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.net.Uri;
import android.os.Build;
import android.provider.Settings;
import androidx.core.app.ActivityCompat;
import androidx.core.app.NotificationManagerCompat;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

/**
 * The live pulse, switched on and looked after from the page (`live-pulse.ts` in web-core,
 * the card in Settings → Devices): on or off, the band found, the latest reading, what Android
 * allows (Bluetooth, notifications, the alarm over the lock screen and over other apps), and a
 * test of the alarm.
 */
@CapacitorPlugin(name = "LivePulse")
public class LivePulsePlugin extends Plugin {

    private static final int BLUETOOTH_REQUEST = 4213;

    @PluginMethod
    public void status(PluginCall call) {
        guarded(call, () -> call.resolve(now()));
    }

    @PluginMethod
    public void configure(PluginCall call) {
        guarded(call, () -> {
            boolean enabled = Boolean.TRUE.equals(call.getBoolean("enabled", false));
            Context context = getContext();
            new PulseStore(context).setEnabled(enabled);
            if (enabled) {
                PulseService.restart(context);
            } else {
                PulseService.stop(context);
            }
            call.resolve(now());
        });
    }

    /** Another band: the saved one is forgotten and looked for again. */
    @PluginMethod
    public void forget(PluginCall call) {
        guarded(call, () -> {
            Context context = getContext();
            new PulseStore(context).forgetDevice();
            PulseService.restart(context);
            call.resolve(now());
        });
    }

    /** "Nearby devices" (Bluetooth): Android's question once, then the app's settings. */
    @PluginMethod
    public void allowBluetooth(PluginCall call) {
        guarded(call, () -> {
            Activity activity = getActivity();
            if (activity == null) {
                call.reject("The app is not on the screen");
                return;
            }
            SharedPreferences asked = activity.getSharedPreferences("pulse", Context.MODE_PRIVATE);
            if (asked.getBoolean("askedBluetooth", false)) {
                Intent details = new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS)
                    .setData(Uri.parse("package:" + activity.getPackageName()));
                open(call, details);
                return;
            }
            asked.edit().putBoolean("askedBluetooth", true).apply();
            String[] permissions = PulseService.permissions();
            if (Build.VERSION.SDK_INT >= 33) {
                permissions = append(permissions, "android.permission.POST_NOTIFICATIONS");
            }
            ActivityCompat.requestPermissions(activity, permissions, BLUETOOTH_REQUEST);
            call.resolve();
        });
    }

    /** Android 14: "Full screen notifications" — the alarm over the lock screen. */
    @PluginMethod
    public void openFullScreen(PluginCall call) {
        guarded(call, () -> {
            Intent intent = Build.VERSION.SDK_INT >= 34
                ? new Intent(Settings.ACTION_MANAGE_APP_USE_FULL_SCREEN_INTENT)
                    .setData(Uri.parse("package:" + getContext().getPackageName()))
                : appSettings();
            open(call, intent);
        });
    }

    /** "Display over other apps": the red screen at once while the phone is in use. */
    @PluginMethod
    public void openOverlay(PluginCall call) {
        guarded(call, () -> open(call, new Intent(Settings.ACTION_MANAGE_OVERLAY_PERMISSION)
            .setData(Uri.parse("package:" + getContext().getPackageName()))));
    }

    /** The alarm as it will be, with the latest pulse (or the threshold). */
    @PluginMethod
    public void testAlarm(PluginCall call) {
        guarded(call, () -> {
            PulseStore store = new PulseStore(getContext());
            int bpm = store.lastBpm() > 0 ? store.lastBpm() : store.threshold();
            PulseAlarm.raise(getContext(), bpm, store.threshold());
            call.resolve();
        });
    }

    private JSObject now() {
        Context context = getContext();
        PulseStore store = new PulseStore(context);
        JSObject result = new JSObject();
        result.put("enabled", store.enabled());
        result.put("state", store.enabled() ? store.state() : "off");
        result.put("device", store.deviceName());
        result.put("bpm", store.lastBpm());
        result.put("at", store.lastAt());
        result.put("threshold", store.threshold());
        result.put("error", store.error());
        result.put("bluetooth", PulseService.hasBluetooth(context));
        result.put("notifications", NotificationManagerCompat.from(context).areNotificationsEnabled());
        result.put("fullScreen", PulseAlarm.canCoverScreen(context));
        result.put("overlay", PulseAlarm.canDrawOver(context));
        return result;
    }

    private Intent appSettings() {
        return new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS)
            .setData(Uri.parse("package:" + getContext().getPackageName()));
    }

    private void open(PluginCall call, Intent intent) {
        Activity activity = getActivity();
        if (activity == null) {
            call.reject("The app is not on the screen");
            return;
        }
        try {
            activity.startActivity(intent);
        } catch (ActivityNotFoundException e) {
            activity.startActivity(appSettings());
        }
        call.resolve();
    }

    private static String[] append(String[] list, String item) {
        String[] longer = java.util.Arrays.copyOf(list, list.length + 1);
        longer[list.length] = item;
        return longer;
    }

    /** As in PhoneSensorsPlugin: a method that throws would leave the page's call waiting. */
    private interface Body {
        void run() throws Exception;
    }

    private static void guarded(PluginCall call, Body body) {
        try {
            body.run();
        } catch (Exception e) {
            call.reject(e.getClass().getSimpleName() + ": " + e.getMessage());
        }
    }
}
