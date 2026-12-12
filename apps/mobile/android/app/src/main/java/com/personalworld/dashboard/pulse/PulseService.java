package com.personalworld.dashboard.pulse;

import android.Manifest;
import android.annotation.SuppressLint;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.bluetooth.BluetoothAdapter;
import android.bluetooth.BluetoothDevice;
import android.bluetooth.BluetoothGatt;
import android.bluetooth.BluetoothGattCallback;
import android.bluetooth.BluetoothGattCharacteristic;
import android.bluetooth.BluetoothGattDescriptor;
import android.bluetooth.BluetoothGattService;
import android.bluetooth.BluetoothManager;
import android.bluetooth.BluetoothProfile;
import android.bluetooth.le.BluetoothLeScanner;
import android.bluetooth.le.ScanCallback;
import android.bluetooth.le.ScanFilter;
import android.bluetooth.le.ScanResult;
import android.bluetooth.le.ScanSettings;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.content.pm.ServiceInfo;
import android.os.Build;
import android.os.Handler;
import android.os.IBinder;
import android.os.Looper;
import android.os.ParcelUuid;
import android.util.Log;
import androidx.core.app.NotificationCompat;
import androidx.core.content.ContextCompat;
import com.personalworld.dashboard.MainActivity;
import com.personalworld.dashboard.R;
import com.personalworld.dashboard.sensors.SensorsStore;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.util.Collections;
import java.util.UUID;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import org.json.JSONObject;

/**
 * The live pulse (docs/proposals/live-pulse.md): the band's "Heart rate sharing" broadcasts the
 * pulse over the standard Bluetooth LE Heart Rate Service; this service finds the band (once, then
 * by its address), keeps the connection — Android reconnects by itself when the band comes back
 * in reach — and reads every measurement, about one a second.
 *
 * The alarm is decided here, on the phone, without the server (PulseAlarmRule, PulseAlarm). Each
 * reading goes to the dashboard with the phone's device token: every 2 s while a dashboard is
 * open, every 30 s otherwise, and at once on an alarm or a lost band. The answer brings the
 * threshold of the profile. Nothing is kept on the phone but the latest reading.
 */
public class PulseService extends Service {

    private static final String TAG = "PulseService";
    private static final String CHANNEL = "pulse";
    private static final int NOTIFICATION_ID = 7311;

    static final UUID HEART_RATE_SERVICE = UUID.fromString("0000180d-0000-1000-8000-00805f9b34fb");
    static final UUID HEART_RATE_MEASUREMENT = UUID.fromString("00002a37-0000-1000-8000-00805f9b34fb");
    static final UUID CLIENT_CONFIG = UUID.fromString("00002902-0000-1000-8000-00805f9b34fb");

    /** A dashboard is open: this often. */
    private static final long WATCHED_MS = 2_000;
    /** Nobody looks: this often, so "no signal" and the last value stay true. */
    private static final long UNWATCHED_MS = 30_000;
    /** No measurement this long from a connected band: it is lost. */
    private static final long SILENT_MS = 15_000;
    /** A scan finds nothing this long: it stops, and starts again later. */
    private static final long SCAN_MS = 30_000;
    private static final long RETRY_MS = 60_000;
    /** The shade's line is redrawn at most this often. */
    private static final long STATUS_MS = 5_000;

    private final Handler handler = new Handler(Looper.getMainLooper());
    private final ExecutorService sender = Executors.newSingleThreadExecutor();
    private final PulseAlarmRule rule = new PulseAlarmRule();
    private PulseStore store;
    private BluetoothGatt gatt;
    private BluetoothLeScanner scanner;
    private ScanCallback scanCallback;
    private boolean running;

    private volatile boolean watching = true;
    private long lastSent;
    private long lastReading;
    private long lastStatus;
    private boolean lostSent;

    /** Reading the band when it is on and allowed; safe to call again. */
    public static void start(Context context) {
        if (!new PulseStore(context).enabled() || !new SensorsStore(context).configured() || !hasBluetooth(context)) {
            return;
        }
        try {
            ContextCompat.startForegroundService(context, new Intent(context, PulseService.class));
        } catch (RuntimeException e) {
            // Android 12 and later do not start it from the background: the app's next start does.
            Log.w(TAG, "The live pulse did not start", e);
        }
    }

    public static void stop(Context context) {
        context.stopService(new Intent(context, PulseService.class));
        new PulseStore(context).setState("off");
    }

    /** Another band, or the same paired again: looked for anew. */
    public static void restart(Context context) {
        stop(context);
        start(context);
    }

    /** Android 12 and later: "Nearby devices"; before it, the location (a scan needs it). */
    public static String[] permissions() {
        return Build.VERSION.SDK_INT >= Build.VERSION_CODES.S
            ? new String[] {Manifest.permission.BLUETOOTH_SCAN, Manifest.permission.BLUETOOTH_CONNECT}
            : new String[] {Manifest.permission.ACCESS_FINE_LOCATION};
    }

    public static boolean hasBluetooth(Context context) {
        for (String permission : permissions()) {
            if (ContextCompat.checkSelfPermission(context, permission) != PackageManager.PERMISSION_GRANTED) {
                return false;
            }
        }
        return true;
    }

    @Override
    public void onCreate() {
        super.onCreate();
        store = new PulseStore(this);
    }

    @Override
    public int onStartCommand(Intent intent, int flags, int startId) {
        Notification notification = status(getString(R.string.pulse_searching));
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
            startForeground(NOTIFICATION_ID, notification, ServiceInfo.FOREGROUND_SERVICE_TYPE_CONNECTED_DEVICE);
        } else {
            startForeground(NOTIFICATION_ID, notification);
        }
        if (!store.enabled() || !new SensorsStore(this).configured() || !hasBluetooth(this)) {
            stopSelf();
            return START_NOT_STICKY;
        }
        if (!running) {
            running = true;
            handler.post(this::connect);
            handler.postDelayed(watchdog, SILENT_MS);
        }
        // Killed for memory: Android starts it again.
        return START_STICKY;
    }

    @Override
    @SuppressLint("MissingPermission")
    public void onDestroy() {
        running = false;
        handler.removeCallbacksAndMessages(null);
        stopScan();
        if (gatt != null) {
            gatt.close();
            gatt = null;
        }
        store.setState("off");
        sender.shutdown();
        super.onDestroy();
    }

    @Override
    public IBinder onBind(Intent intent) {
        return null;
    }

    // --- Finding the band and keeping the connection ---

    @SuppressLint("MissingPermission")
    private void connect() {
        if (!running) {
            return;
        }
        BluetoothManager manager = getSystemService(BluetoothManager.class);
        BluetoothAdapter adapter = manager == null ? null : manager.getAdapter();
        if (adapter == null || !adapter.isEnabled()) {
            setState("lost", getString(R.string.pulse_bluetooth_off));
            handler.postDelayed(this::connect, RETRY_MS);
            return;
        }
        String address = store.address();
        if (address.isEmpty()) {
            scan(adapter);
            return;
        }
        setState("connecting", null);
        try {
            BluetoothDevice device = adapter.getRemoteDevice(address);
            // autoConnect: Android connects whenever the band is in reach, and again after a loss.
            gatt = device.connectGatt(this, true, callback, BluetoothDevice.TRANSPORT_LE);
        } catch (IllegalArgumentException e) {
            store.forgetDevice();
            handler.post(this::connect);
        }
    }

    @SuppressLint("MissingPermission")
    private void scan(BluetoothAdapter adapter) {
        scanner = adapter.getBluetoothLeScanner();
        if (scanner == null) {
            handler.postDelayed(this::connect, RETRY_MS);
            return;
        }
        setState("searching", null);
        scanCallback = new ScanCallback() {
            @Override
            @SuppressLint("MissingPermission")
            public void onScanResult(int type, ScanResult result) {
                BluetoothDevice device = result.getDevice();
                stopScan();
                store.setDevice(device.getAddress(), device.getName());
                handler.post(PulseService.this::connect);
            }

            @Override
            public void onScanFailed(int errorCode) {
                setState("lost", "Scan failed: " + errorCode);
                handler.postDelayed(PulseService.this::connect, RETRY_MS);
            }
        };
        ScanFilter filter = new ScanFilter.Builder()
            .setServiceUuid(new ParcelUuid(HEART_RATE_SERVICE))
            .build();
        ScanSettings settings = new ScanSettings.Builder()
            .setScanMode(ScanSettings.SCAN_MODE_LOW_LATENCY)
            .build();
        scanner.startScan(Collections.singletonList(filter), settings, scanCallback);
        handler.postDelayed(() -> {
            if (scanCallback != null) {
                stopScan();
                setState("lost", getString(R.string.pulse_not_found));
                handler.postDelayed(this::connect, RETRY_MS);
            }
        }, SCAN_MS);
    }

    @SuppressLint("MissingPermission")
    private void stopScan() {
        if (scanner != null && scanCallback != null) {
            try {
                scanner.stopScan(scanCallback);
            } catch (IllegalStateException ignored) {
                // Bluetooth went off meanwhile.
            }
        }
        scanCallback = null;
    }

    private final BluetoothGattCallback callback = new BluetoothGattCallback() {
        @Override
        @SuppressLint("MissingPermission")
        public void onConnectionStateChange(BluetoothGatt g, int status, int newState) {
            if (newState == BluetoothProfile.STATE_CONNECTED) {
                setState("connected", null);
                g.discoverServices();
            } else if (newState == BluetoothProfile.STATE_DISCONNECTED) {
                handler.post(() -> lost());
                // autoConnect brings it back; nothing else to do.
            }
        }

        @Override
        @SuppressLint("MissingPermission")
        public void onServicesDiscovered(BluetoothGatt g, int status) {
            BluetoothGattService service = g.getService(HEART_RATE_SERVICE);
            BluetoothGattCharacteristic measurement =
                service == null ? null : service.getCharacteristic(HEART_RATE_MEASUREMENT);
            if (measurement == null) {
                // Not broadcasting: "Heart rate sharing" is off on the band.
                setState("lost", getString(R.string.pulse_not_shared));
                return;
            }
            g.setCharacteristicNotification(measurement, true);
            BluetoothGattDescriptor config = measurement.getDescriptor(CLIENT_CONFIG);
            if (config == null) {
                return;
            }
            if (Build.VERSION.SDK_INT >= 33) {
                g.writeDescriptor(config, BluetoothGattDescriptor.ENABLE_NOTIFICATION_VALUE);
            } else {
                config.setValue(BluetoothGattDescriptor.ENABLE_NOTIFICATION_VALUE);
                g.writeDescriptor(config);
            }
        }

        @Override
        public void onCharacteristicChanged(BluetoothGatt g, BluetoothGattCharacteristic c, byte[] value) {
            if (HEART_RATE_MEASUREMENT.equals(c.getUuid())) {
                handler.post(() -> reading(parse(value)));
            }
        }

        /** Android 12 and earlier call this one. */
        @Override
        @SuppressWarnings("deprecation")
        public void onCharacteristicChanged(BluetoothGatt g, BluetoothGattCharacteristic c) {
            if (Build.VERSION.SDK_INT < 33 && HEART_RATE_MEASUREMENT.equals(c.getUuid())) {
                byte[] value = c.getValue();
                handler.post(() -> reading(parse(value)));
            }
        }
    };

    /**
     * The Heart Rate Measurement: a flags byte (bit 0 — the value is 16 bits), then the pulse.
     * `0` — the sensor does not touch the skin.
     */
    static int parse(byte[] value) {
        if (value == null || value.length < 2) {
            return 0;
        }
        boolean wide = (value[0] & 0x01) != 0;
        if (wide) {
            return value.length < 3 ? 0 : (value[1] & 0xFF) | ((value[2] & 0xFF) << 8);
        }
        return value[1] & 0xFF;
    }

    // --- Each reading: the alarm, the shade, the dashboard ---

    private void reading(int bpm) {
        long now = System.currentTimeMillis();
        if (bpm <= 0) {
            lost();
            return;
        }
        lastReading = now;
        lostSent = false;
        store.setLast(bpm, now);
        if (!"connected".equals(store.state())) {
            setState("connected", null);
        }
        int threshold = store.threshold();
        boolean alarm = rule.onReading(bpm, threshold, now);
        if (alarm) {
            PulseAlarm.raise(this, bpm, threshold);
        }
        if (now - lastStatus >= STATUS_MS || alarm) {
            lastStatus = now;
            notifyStatus(getString(R.string.pulse_now, bpm));
        }
        if (alarm || now - lastSent >= (watching ? WATCHED_MS : UNWATCHED_MS)) {
            lastSent = now;
            send(bpm, now, alarm);
        }
    }

    /** The band is gone (out of reach, off the wrist, its sharing off): "no signal", once. */
    private void lost() {
        rule.onLost();
        if (!running) {
            return;
        }
        setState("lost", null);
        if (!lostSent) {
            lostSent = true;
            long now = System.currentTimeMillis();
            lastSent = now;
            send(null, now, false);
        }
    }

    /** A connected band that went quiet is lost too. */
    private final Runnable watchdog = new Runnable() {
        @Override
        public void run() {
            if (!running) {
                return;
            }
            if (lastReading > 0 && System.currentTimeMillis() - lastReading > SILENT_MS) {
                lost();
            } else if (lostSent && System.currentTimeMillis() - lastSent >= UNWATCHED_MS) {
                // Still nothing: told again now and then, so the page knows the phone is alive.
                lastSent = System.currentTimeMillis();
                send(null, lastSent, false);
            }
            handler.postDelayed(this, SILENT_MS / 3);
        }
    };

    private void send(Integer bpm, long at, boolean alarm) {
        if (sender.isShutdown()) {
            return;
        }
        sender.execute(() -> {
            SensorsStore sensors = new SensorsStore(this);
            if (!sensors.configured()) {
                return;
            }
            HttpURLConnection connection = null;
            try {
                JSONObject body = new JSONObject()
                    .put("bpm", bpm == null ? JSONObject.NULL : bpm)
                    .put("at", at)
                    .put("alarm", alarm);
                connection = (HttpURLConnection) new URL(sensors.server() + "/api/medical/band/live").openConnection();
                connection.setConnectTimeout(5_000);
                connection.setReadTimeout(5_000);
                connection.setRequestMethod("POST");
                connection.setDoOutput(true);
                connection.setRequestProperty("Content-Type", "application/json");
                connection.setRequestProperty("Authorization", "Device " + sensors.token());
                try (OutputStream out = connection.getOutputStream()) {
                    out.write(body.toString().getBytes(StandardCharsets.UTF_8));
                }
                if (connection.getResponseCode() / 100 != 2) {
                    return;
                }
                try (InputStream in = connection.getInputStream()) {
                    JSONObject answer = new JSONObject(new String(readAll(in), StandardCharsets.UTF_8));
                    watching = answer.optBoolean("watching", watching);
                    int threshold = answer.optInt("threshold", 0);
                    if (threshold > 0) {
                        store.setThreshold(threshold);
                    }
                }
            } catch (Exception e) {
                // No network: the alarm works on the phone anyway; the next reading tries again.
                Log.d(TAG, "The pulse was not sent", e);
            } finally {
                if (connection != null) {
                    connection.disconnect();
                }
            }
        });
    }

    private static byte[] readAll(InputStream in) throws IOException {
        java.io.ByteArrayOutputStream out = new java.io.ByteArrayOutputStream();
        byte[] buffer = new byte[1024];
        int read;
        while ((read = in.read(buffer)) != -1) {
            out.write(buffer, 0, read);
        }
        return out.toByteArray();
    }

    // --- The state for the card and the line in the shade ---

    private void setState(String state, String error) {
        store.setState(state);
        store.setError(error);
        if ("searching".equals(state)) {
            notifyStatus(getString(R.string.pulse_searching));
        } else if ("connecting".equals(state)) {
            notifyStatus(getString(R.string.pulse_connecting));
        } else if ("lost".equals(state)) {
            notifyStatus(getString(R.string.pulse_no_signal));
        }
    }

    private void notifyStatus(String title) {
        NotificationManager manager = getSystemService(NotificationManager.class);
        if (manager != null) {
            manager.notify(NOTIFICATION_ID, status(title));
        }
    }

    private Notification status(String title) {
        NotificationManager manager = getSystemService(NotificationManager.class);
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O && manager != null) {
            // Low: no sound, no pop-up, only a line in the shade.
            NotificationChannel channel = new NotificationChannel(CHANNEL, getString(R.string.pulse_channel), NotificationManager.IMPORTANCE_LOW);
            channel.setShowBadge(false);
            manager.createNotificationChannel(channel);
        }
        int flags = Build.VERSION.SDK_INT >= Build.VERSION_CODES.M ? PendingIntent.FLAG_IMMUTABLE : 0;
        Intent open = new Intent(this, MainActivity.class)
            .setData(android.net.Uri.parse("personaldashboard://health/band"));
        return new NotificationCompat.Builder(this, CHANNEL)
            .setSmallIcon(android.R.drawable.ic_menu_compass)
            .setContentTitle(title)
            .setContentText(getString(R.string.pulse_threshold, store.threshold()))
            .setContentIntent(PendingIntent.getActivity(this, 11, open, flags))
            .setOngoing(true)
            .setOnlyAlertOnce(true)
            .setPriority(NotificationCompat.PRIORITY_LOW)
            .build();
    }
}
