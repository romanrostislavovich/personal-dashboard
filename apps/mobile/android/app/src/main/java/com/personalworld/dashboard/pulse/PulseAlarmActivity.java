package com.personalworld.dashboard.pulse;

import android.app.Activity;
import android.content.Intent;
import android.graphics.Color;
import android.graphics.Typeface;
import android.os.Build;
import android.os.Bundle;
import android.util.TypedValue;
import android.view.Gravity;
import android.view.WindowManager;
import android.window.OnBackInvokedDispatcher;
import android.widget.Button;
import android.widget.LinearLayout;
import android.widget.TextView;
import com.personalworld.dashboard.R;

/**
 * The red screen of the pulse alarm, over the lock screen: the pulse, what to do, and one big
 * button that stops the sound. Back does not close it — the alarm is not to be brushed away.
 */
public class PulseAlarmActivity extends Activity {

    private TextView title;
    private TextView text;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O_MR1) {
            setShowWhenLocked(true);
            setTurnScreenOn(true);
        } else {
            getWindow().addFlags(WindowManager.LayoutParams.FLAG_SHOW_WHEN_LOCKED
                | WindowManager.LayoutParams.FLAG_TURN_SCREEN_ON);
        }
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);

        LinearLayout layout = new LinearLayout(this);
        layout.setOrientation(LinearLayout.VERTICAL);
        layout.setGravity(Gravity.CENTER);
        layout.setBackgroundColor(0xFFB71C1C);
        int pad = dp(32);
        layout.setPadding(pad, pad, pad, pad);

        title = new TextView(this);
        title.setTextColor(Color.WHITE);
        title.setTypeface(Typeface.DEFAULT_BOLD);
        title.setTextSize(TypedValue.COMPLEX_UNIT_SP, 44);
        title.setGravity(Gravity.CENTER);
        layout.addView(title);

        text = new TextView(this);
        text.setTextColor(Color.WHITE);
        text.setTextSize(TypedValue.COMPLEX_UNIT_SP, 20);
        text.setGravity(Gravity.CENTER);
        text.setPadding(0, dp(24), 0, dp(48));
        layout.addView(text);

        Button fine = new Button(this);
        fine.setText(R.string.pulse_alarm_fine);
        fine.setTextSize(TypedValue.COMPLEX_UNIT_SP, 22);
        fine.setTextColor(0xFFB71C1C);
        fine.setBackgroundColor(Color.WHITE);
        fine.setPadding(dp(32), dp(20), dp(32), dp(20));
        fine.setOnClickListener(v -> {
            PulseAlarm.dismiss(this);
            finish();
        });
        layout.addView(fine, new LinearLayout.LayoutParams(
            LinearLayout.LayoutParams.MATCH_PARENT, LinearLayout.LayoutParams.WRAP_CONTENT));

        setContentView(layout);
        show(getIntent());
        if (Build.VERSION.SDK_INT >= 33) {
            // Android 13+ (predictive back) never calls onBackPressed: Back is taken here instead.
            getOnBackInvokedDispatcher().registerOnBackInvokedCallback(
                OnBackInvokedDispatcher.PRIORITY_DEFAULT, () -> { });
        }
    }

    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        show(intent);
    }

    @Override
    @SuppressWarnings("deprecation")
    public void onBackPressed() {
        // Only the button closes it.
    }

    private void show(Intent intent) {
        int bpm = intent.getIntExtra(PulseAlarm.EXTRA_BPM, 0);
        int threshold = intent.getIntExtra(PulseAlarm.EXTRA_THRESHOLD, PulseStore.DEFAULT_THRESHOLD);
        title.setText(getString(R.string.pulse_alarm_title, bpm));
        text.setText(getString(R.string.pulse_alarm_text, threshold));
    }

    private int dp(int value) {
        return Math.round(value * getResources().getDisplayMetrics().density);
    }
}
