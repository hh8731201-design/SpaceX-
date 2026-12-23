package app.space.study.timer;

import android.Manifest;
import android.app.AlarmManager;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.IntentFilter;
import android.net.Uri;
import android.os.Build;
import android.provider.Settings;
import androidx.core.content.ContextCompat;
import com.getcapacitor.JSObject;
import com.getcapacitor.PermissionState;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;
import com.getcapacitor.annotation.PermissionCallback;

@CapacitorPlugin(
    name = "SpaceTimer",
    permissions = {
        @Permission(
            alias = "notifications",
            strings = { Manifest.permission.POST_NOTIFICATIONS }
        )
    }
)
public class SpaceTimerPlugin extends Plugin {
    private BroadcastReceiver stateReceiver;

    @Override
    public void load() {
        super.load();
        SpaceTimerNotificationHelper.ensureChannels(getContext());

        stateReceiver = new BroadcastReceiver() {
            @Override
            public void onReceive(Context context, Intent intent) {
                emitStatus();
            }
        };

        IntentFilter filter = new IntentFilter(TimerCompletionReceiver.ACTION_STATE_UPDATED);
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            getContext().registerReceiver(stateReceiver, filter, Context.RECEIVER_NOT_EXPORTED);
        } else {
            ContextCompat.registerReceiver(
                getContext(),
                stateReceiver,
                filter,
                ContextCompat.RECEIVER_NOT_EXPORTED
            );
        }
    }

    @Override
    protected void handleOnResume() {
        super.handleOnResume();
        // Check if timer completed while app was minimized or killed
        long now = System.currentTimeMillis();
        TimerSnapshot s = TimerStateStore.load(getContext());
        if (s.isPomodoroExpired(now)) {
            TimerCompletionReceiver.handleCompletion(getContext(), now);
        }
        emitStatus();
    }

    @Override
    protected void handleOnDestroy() {
        if (stateReceiver != null) {
            try {
                getContext().unregisterReceiver(stateReceiver);
            } catch (IllegalArgumentException ignored) {}
            stateReceiver = null;
        }
        super.handleOnDestroy();
    }

    private JSObject buildStatusObject() {
        Context ctx = getContext();
        TimerSnapshot s = TimerStateStore.load(ctx);
        boolean overlayPerm = Settings.canDrawOverlays(ctx);
        boolean notifPerm = SpaceTimerNotificationHelper.hasNotificationPermission(ctx);
        boolean exactAlarm = true;
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
            AlarmManager am = (AlarmManager) ctx.getSystemService(Context.ALARM_SERVICE);
            exactAlarm = am != null && am.canScheduleExactAlarms();
        }

        JSObject out = new JSObject();
        out.put("isNative", true);
        out.put("overlayPermission", overlayPerm);
        out.put("notificationPermission", notifPerm ? "granted" : "prompt");
        out.put("exactAlarmAllowed", exactAlarm);
        out.put("overlayEnabled", s.overlayEnabled && overlayPerm);
        out.put("state", s.toJSObject());
        return out;
    }

    private void emitStatus() {
        notifyListeners("timerStateChanged", buildStatusObject(), true);
    }

    @PluginMethod
    public void getStatus(PluginCall call) {
        call.resolve(buildStatusObject());
    }

    @PluginMethod
    public void requestOverlayPermission(PluginCall call) {
        Context ctx = getContext();
        if (Settings.canDrawOverlays(ctx)) {
            call.resolve(buildStatusObject());
            return;
        }
        Intent intent = new Intent(
            Settings.ACTION_MANAGE_OVERLAY_PERMISSION,
            Uri.parse("package:" + ctx.getPackageName())
        );
        intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        ctx.startActivity(intent);
        call.resolve(buildStatusObject());
    }

    @PluginMethod
    public void requestNotificationPermission(PluginCall call) {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.TIRAMISU) {
            call.resolve(buildStatusObject());
            return;
        }
        if (getPermissionState("notifications") == PermissionState.GRANTED) {
            call.resolve(buildStatusObject());
            return;
        }
        requestPermissionForAlias("notifications", call, "notificationsCallback");
    }

    @PermissionCallback
    private void notificationsCallback(PluginCall call) {
        JSObject status = buildStatusObject();
        emitStatus();
        call.resolve(status);
    }

    @PluginMethod
    public void requestExactAlarmPermission(PluginCall call) {
        Context ctx = getContext();
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
            AlarmManager am = (AlarmManager) ctx.getSystemService(Context.ALARM_SERVICE);
            if (am != null && !am.canScheduleExactAlarms()) {
                Intent intent = new Intent(
                    Settings.ACTION_REQUEST_SCHEDULE_EXACT_ALARM,
                    Uri.parse("package:" + ctx.getPackageName())
                );
                intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                ctx.startActivity(intent);
            }
        }
        call.resolve(buildStatusObject());
    }

    @PluginMethod
    public void syncState(PluginCall call) {
        Context ctx = getContext();
        TimerSnapshot s = TimerStateStore.load(ctx);

        if (call.hasOption("mode")) s.mode = call.getString("mode", s.mode);
        if (call.hasOption("phase")) s.phase = call.getString("phase", s.phase);
        if (call.hasOption("status")) s.status = call.getString("status", s.status);
        if (call.hasOption("durationSeconds")) {
            s.durationSeconds = call.getLong("durationSeconds", s.durationSeconds);
        }
        if (call.hasOption("accumulatedSeconds")) {
            Double acc = call.getDouble("accumulatedSeconds");
            if (acc != null) s.accumulatedSeconds = acc;
        }
        if (call.hasOption("startedAtMs")) {
            Long started = call.getLong("startedAtMs");
            s.startedAtMs = started != null ? started : 0L;
        }
        if (call.hasOption("pomodoroCycle")) {
            s.pomodoroCycle = call.getInt("pomodoroCycle", s.pomodoroCycle);
        }
        if (call.hasOption("cyclesBeforeLongBreak")) {
            s.cyclesBeforeLongBreak = call.getInt("cyclesBeforeLongBreak", s.cyclesBeforeLongBreak);
        }
        if (call.hasOption("activeTopic")) {
            s.activeTopic = call.getString("activeTopic", "");
        }
        if (call.hasOption("activeSubjectName")) {
            s.activeSubjectName = call.getString("activeSubjectName", "");
        }
        if (call.hasOption("sessionStartedAtIso")) {
            s.sessionStartedAtIso = call.getString("sessionStartedAtIso", "");
        }
        if (call.hasOption("overlayEnabled")) {
            s.overlayEnabled = call.getBoolean("overlayEnabled", s.overlayEnabled);
        }
        if (call.hasOption("notificationsEnabled")) {
            s.notificationsEnabled = call.getBoolean("notificationsEnabled", s.notificationsEnabled);
        }
        if (call.hasOption("soundAlertsEnabled")) {
            s.soundAlertsEnabled = call.getBoolean("soundAlertsEnabled", s.soundAlertsEnabled);
        }
        s.updatedAtMs = System.currentTimeMillis();

        TimerStateStore.save(ctx, s);

        if ("running".equals(s.status) && "pomodoro".equals(s.mode)) {
            TimerCompletionReceiver.scheduleAlarm(ctx, s);
        } else {
            TimerCompletionReceiver.cancelAlarm(ctx);
        }

        SpaceTimerService.syncService(ctx, s);
        call.resolve(buildStatusObject());
    }

    @PluginMethod
    public void setOverlayEnabled(PluginCall call) {
        Context ctx = getContext();
        boolean enabled = call.getBoolean("enabled", false);
        if (enabled && !Settings.canDrawOverlays(ctx)) {
            call.reject("Overlay permission is not granted.");
            return;
        }
        TimerSnapshot s = TimerStateStore.load(ctx);
        s.overlayEnabled = enabled;
        s.updatedAtMs = System.currentTimeMillis();
        TimerStateStore.save(ctx, s);
        SpaceTimerService.syncService(ctx, s);
        JSObject status = buildStatusObject();
        emitStatus();
        call.resolve(status);
    }

    @PluginMethod
    public void clearPendingCompletion(PluginCall call) {
        Context ctx = getContext();
        String expectedId = call.getString("completionId", "");
        TimerSnapshot s = TimerStateStore.load(ctx);
        if (expectedId.isEmpty() || expectedId.equals(s.pendingCompletionId)) {
            s.pendingCompletionId = "";
            s.pendingCompletionPhase = "";
            s.pendingCompletionFocusSeconds = 0L;
            s.pendingCompletionAtMs = 0L;
            TimerStateStore.save(ctx, s);
        }
        call.resolve(buildStatusObject());
    }

    @PluginMethod
    public void notifyCompleted(PluginCall call) {
        Context ctx = getContext();
        String completionId = call.getString("completionId", "");
        String completedPhase = call.getString("completedPhase", "focus");
        String subjectName = call.getString("subjectName", "");
        boolean allowSound = call.getBoolean("allowSound", true);
        SpaceTimerNotificationHelper.showCompletionNotification(
            ctx,
            completionId,
            completedPhase,
            subjectName,
            allowSound
        );
        call.resolve(buildStatusObject());
    }
}
