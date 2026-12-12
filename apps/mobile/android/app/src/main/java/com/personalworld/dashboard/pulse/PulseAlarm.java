package com.personalworld.dashboard.pulse;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.media.AudioAttributes;
import android.media.AudioManager;
import android.media.MediaPlayer;
import android.media.RingtoneManager;
import android.net.Uri;
import android.os.Build;
import android.os.Handler;
import android.os.Looper;
import android.os.VibrationEffect;
import android.os.Vibrator;
import android.provider.Settings;
import android.util.Log;
import androidx.core.app.NotificationCompat;
import com.personalworld.dashboard.R;

/**
 * The pulse alarm, made not to be missed (the owner asked for "like the emergency alerts"): a
 * red screen over everything, the lock screen too (PulseAlarmActivity, through a full-screen
 * notification — or at once while the app may draw over other apps), the alarm's sound on the
 * alarm stream at full volume (it plays in Do Not Disturb, which lets alarms through) and a
 * vibration, until "I'm fine" is pressed or three minutes pass. The volume is put back after.
 */
public final class PulseAlarm {

    private static final String TAG = "PulseAlarm";
    static final String CHANNEL = "pulse-alarm";
    static final int NOTIFICATION_ID = 7312;
    static final String EXTRA_BPM = "bpm";
    static final String EXTRA_THRESHOLD = "threshold";
    /** The sound stops by itself after this long; the notification stays. */
    private static final long SOUND_MS = 3 * 60_000;
    private static final long[] VIBRATION = {0, 800, 400, 800, 400, 800, 1200};

    private static MediaPlayer player;
    private static Integer volumeBefore;
    private static final Handler main = new Handler(Looper.getMainLooper());

    private PulseAlarm() {}

    /** Raises the alarm; safe to call from any thread. */
    public static void raise(Context context, int bpm, int threshold) {
        Context app = context.getApplicationContext();
        main.post(() -> {
            sound(app);
            vibrate(app);
            show(app, bpm, threshold);
            main.removeCallbacks(SILENCE);
            main.postDelayed(SILENCE, SOUND_MS);
        });
    }

    /** "I'm fine": the sound, the vibration and the notification go. */
    public static void dismiss(Context context) {
        Context app = context.getApplicationContext();
        main.post(() -> {
            silence(app);
            NotificationManager manager = app.getSystemService(NotificationManager.class);
            if (manager != null) {
                manager.cancel(NOTIFICATION_ID);
            }
        });
    }

    /** Whether Android lets the alarm cover the lock screen (Android 14 asks the user). */
    public static boolean canCoverScreen(Context context) {
        if (Build.VERSION.SDK_INT < 34) {
            return true;
        }
        NotificationManager manager = context.getSystemService(NotificationManager.class);
        return manager != null && manager.canUseFullScreenIntent();
    }

    /** Whether the app may open the alarm over another app in use ("Display over other apps"). */
    public static boolean canDrawOver(Context context) {
        return Build.VERSION.SDK_INT < Build.VERSION_CODES.M || Settings.canDrawOverlays(context);
    }

    private static Context silenceContext;

    private static final Runnable SILENCE = () -> {
        if (silenceContext != null) {
            silence(silenceContext);
        }
    };

    private static void sound(Context context) {
        silenceContext = context;
        if (player != null) {
            return;
        }
        AudioManager audio = context.getSystemService(AudioManager.class);
        if (audio != null) {
            volumeBefore = audio.getStreamVolume(AudioManager.STREAM_ALARM);
            try {
                audio.setStreamVolume(AudioManager.STREAM_ALARM, audio.getStreamMaxVolume(AudioManager.STREAM_ALARM), 0);
            } catch (SecurityException e) {
                // Do Not Disturb that lets nothing through refuses a change of the volume.
                Log.w(TAG, "The alarm's volume was not raised", e);
            }
        }
        Uri uri = RingtoneManager.getDefaultUri(RingtoneManager.TYPE_ALARM);
        if (uri == null) {
            uri = RingtoneManager.getDefaultUri(RingtoneManager.TYPE_RINGTONE);
        }
        try {
            player = new MediaPlayer();
            player.setAudioAttributes(new AudioAttributes.Builder()
                .setUsage(AudioAttributes.USAGE_ALARM)
                .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION)
                .build());
            player.setDataSource(context, uri);
            player.setLooping(true);
            player.prepare();
            player.start();
        } catch (Exception e) {
            Log.w(TAG, "The alarm's sound did not play", e);
            player = null;
        }
    }

    private static void vibrate(Context context) {
        Vibrator vibrator = context.getSystemService(Vibrator.class);
        if (vibrator == null) {
            return;
        }
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            vibrator.vibrate(VibrationEffect.createWaveform(VIBRATION, 0),
                new AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_ALARM).build());
        } else {
            vibrator.vibrate(VIBRATION, 0);
        }
    }

    private static void silence(Context context) {
        main.removeCallbacks(SILENCE);
        if (player != null) {
            try {
                player.stop();
            } catch (IllegalStateException ignored) {
                // Never started.
            }
            player.release();
            player = null;
        }
        AudioManager audio = context.getSystemService(AudioManager.class);
        if (audio != null && volumeBefore != null) {
            try {
                audio.setStreamVolume(AudioManager.STREAM_ALARM, volumeBefore, 0);
            } catch (SecurityException ignored) {
                // As above: left as it is.
            }
            volumeBefore = null;
        }
        Vibrator vibrator = context.getSystemService(Vibrator.class);
        if (vibrator != null) {
            vibrator.cancel();
        }
    }

    private static void show(Context context, int bpm, int threshold) {
        NotificationManager manager = context.getSystemService(NotificationManager.class);
        if (manager == null) {
            return;
        }
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            NotificationChannel channel = new NotificationChannel(CHANNEL,
                context.getString(R.string.pulse_alarm_channel), NotificationManager.IMPORTANCE_HIGH);
            // The sound is the alarm's own (above): the channel's would be a second one.
            channel.setSound(null, null);
            channel.enableVibration(false);
            channel.setBypassDnd(true);
            channel.setLockscreenVisibility(Notification.VISIBILITY_PUBLIC);
            manager.createNotificationChannel(channel);
        }
        Intent screen = new Intent(context, PulseAlarmActivity.class)
            .putExtra(EXTRA_BPM, bpm)
            .putExtra(EXTRA_THRESHOLD, threshold)
            .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP);
        int flags = PendingIntent.FLAG_UPDATE_CURRENT
            | (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M ? PendingIntent.FLAG_IMMUTABLE : 0);
        PendingIntent open = PendingIntent.getActivity(context, 12, screen, flags);
        manager.notify(NOTIFICATION_ID, new NotificationCompat.Builder(context, CHANNEL)
            .setSmallIcon(android.R.drawable.stat_sys_warning)
            .setContentTitle(context.getString(R.string.pulse_alarm_title, bpm))
            .setContentText(context.getString(R.string.pulse_alarm_text, threshold))
            .setStyle(new NotificationCompat.BigTextStyle()
                .bigText(context.getString(R.string.pulse_alarm_text, threshold)))
            .setCategory(NotificationCompat.CATEGORY_ALARM)
            .setPriority(NotificationCompat.PRIORITY_MAX)
            .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
            .setColor(0xFFD32F2F)
            .setOngoing(true)
            .setContentIntent(open)
            .setFullScreenIntent(open, true)
            .build());
        // The phone in use: a full-screen notification is only a banner then. Drawn over other
        // apps, the red screen comes at once.
        if (canDrawOver(context)) {
            try {
                context.startActivity(screen);
            } catch (RuntimeException e) {
                Log.w(TAG, "The alarm's screen did not open", e);
            }
        }
    }
}
