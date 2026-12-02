package com.personalworld.dashboard.inbox;

import androidx.annotation.NonNull;
import com.capacitorjs.plugins.pushnotifications.MessagingService;
import com.google.firebase.messaging.RemoteMessage;
import com.personalworld.dashboard.sensors.SensorsWorker;
import com.personalworld.dashboard.vpn.AmneziaVpnPlugin;
import java.util.Map;

/**
 * Firebase's messages to the app, in place of the push plugin's own service (the manifest swaps
 * them): the bell's data messages (`pd: 1`) are drawn here — with buttons in the shade — or taken
 * away; anything else, and the new tokens, go to the plugin as before.
 */
public class PushMessagingService extends MessagingService {

    @Override
    public void onMessageReceived(@NonNull RemoteMessage message) {
        Map<String, String> data = message.getData();
        if (!"1".equals(data.get("pd"))) {
            super.onMessageReceived(message);
            return;
        }
        if ("close".equals(data.get("kind"))) {
            InboxNotifications.close(this, data.get("id"));
        } else if ("vpn".equals(data.get("kind"))) {
            // Silent: "turn the VPN on on the phone" (VpnService.switchDevice on the server).
            AmneziaVpnPlugin.fromPush(this, data.get("device"), "1".equals(data.get("up")));
        } else if ("vpn-check".equals(data.get("kind"))) {
            // Silent: "is your VPN on?" — the server stopped hearing the phone (VpnServerService.askPhone).
            AmneziaVpnPlugin.answerCheck(this, data.get("device"), data.get("address"));
        } else if ("revive".equals(data.get("kind"))) {
            // Silent: the server's watchdog heard nothing for long (PhoneWatchdogService).
            SensorsWorker.revive(this);
        } else {
            InboxNotifications.show(this, data);
        }
    }
}
