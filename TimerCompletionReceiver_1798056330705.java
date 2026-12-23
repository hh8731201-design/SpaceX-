package app.space.study.timer;

import android.app.AlarmManager;
import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.os.Build;
import android.os.PowerManager;

/**
 * Handles exact AlarmManager completion wake-ups (even when SPACE is minimized, screen-locked,
 * or terminated by Android) as well as Pause / Resume / Close actions from notification buttons.
 */
public class TimerCompletionReceiver extends BroadcastReceiver {
    public static final String ACTION_ALARM_COMPLETE = "app.space.study.timer.ACTION_ALARM_COMPLETE";
    public static final String ACTION_PAUSE = "app.space.study.timer.ACTION_PAUSE";
    public static final String ACTION_RESUME = "app.space.study.timer.ACTION_RESUME";
    public static final String ACTION_CLOSE_SERVICE = "app.space.study.timer.ACTION_CLOSE_SERVICE";
    public static final String ACTION_STATE_UPDATED = "app.space.study.timer.ACTION_STATE_UPDATED";

    private static final int ALARM_REQUEST_CODE = 5100;

    public static void scheduleAlarm(Context ctx, TimerSnapshot s) {
        cancelAlarm(ctx);
        if (!"pomodoro".equals(s.mode) || !"running".equals(s.status) || s.targetEndAtMs <= 0L) {
            return;
        }
        long now = System.currentTimeMillis();
        long triggerAt = Math.max(now + 250L, s.targetEndAtMs);

        AlarmManager am = (AlarmManager) ctx.getSystemService(Context.ALARM_SERVICE);
        if (am == null) return;

        Intent intent = new Intent(ctx, TimerCompletionReceiver.class);
        intent.setAction(ACTION_ALARM_COMPLETE);
        intent.putExtra("completionId", s.computeCompletionId());

        PendingIntent pi = PendingIntent.getBroadcast(
            ctx,
            ALARM_REQUEST_CODE,
            intent,
            PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
        );

        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
                if (am.canScheduleExactAlarms()) {
                    am.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, triggerAt, pi);
                } else {
                    am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, triggerAt, pi);
                }
            } else {
                am.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, triggerAt, pi);
            }
        } catch (SecurityException ignored) {
            am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, triggerAt, pi);
        }
    }

    public static void cancelAlarm(Context ctx) {
        AlarmManager am = (AlarmManager) ctx.getSystemService(Context.ALARM_SERVICE);
        if (am == null) return;
        Intent intent = new Intent(ctx, TimerCompletionReceiver.class);
        intent.setAction(ACTION_ALARM_COMPLETE);
        PendingIntent pi = PendingIntent.getBroadcast(
            ctx,
            ALARM_REQUEST_CODE,
            intent,
            PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
        );
        am.cancel(pi);
    }

    public static void broadcastStateChanged(Context ctx) {
        Intent i = new Intent(ACTION_STATE_UPDATED);
        i.setPackage(ctx.getPackageName());
        ctx.sendBroadcast(i);
    }

    @Override
    public void onReceive(Context context, Intent intent) {
        if (intent == null || intent.getAction() == null) return;
        String action = intent.getAction();
        long now = System.currentTimeMillis();

        if (ACTION_ALARM_COMPLETE.equals(action)) {
            PowerManager pm = (PowerManager) context.getSystemService(Context.POWER_SERVICE);
            PowerManager.WakeLock wl = null;
            if (pm != null) {
                wl = pm.newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "SPACE:TimerCompletionLock");
                wl.acquire(5000L);
            }
            try {
                handleCompletion(context, now);
            } finally {
                if (wl != null && wl.isHeld()) {
                    wl.release();
                }
            }
        } else if (ACTION_PAUSE.equals(action)) {
            TimerSnapshot s = TimerStateStore.load(context);
            if ("running".equals(s.status)) {
                double elapsed = s.computeElapsedSeconds(now);
                s.accumulatedSeconds = "pomodoro".equals(s.mode)
                    ? Math.min(s.durationSeconds, elapsed)
                    : elapsed;
                s.status = "paused";
                s.startedAtMs = 0L;
                s.targetEndAtMs = 0L;
                s.updatedAtMs = now;
                TimerStateStore.save(context, s);
                cancelAlarm(context);
                SpaceTimerService.syncService(context, s);
                broadcastStateChanged(context);
            }
        } else if (ACTION_RESUME.equals(action)) {
            TimerSnapshot s = TimerStateStore.load(context);
            if ("paused".equals(s.status) || "idle".equals(s.status)) {
                s.status = "running";
                s.startedAtMs = now;
                s.updatedAtMs = now;
                if (s.sessionStartedAtIso == null || s.sessionStartedAtIso.isEmpty()) {
                    s.sessionStartedAtIso = java.time.Instant.ofEpochMilli(now).toString();
                }
                TimerStateStore.save(context, s);
                scheduleAlarm(context, s);
                SpaceTimerService.syncService(context, s);
                broadcastStateChanged(context);
            }
        } else if (ACTION_CLOSE_SERVICE.equals(action)) {
            TimerSnapshot s = TimerStateStore.load(context);
            if ("running".equals(s.status)) {
                double elapsed = s.computeElapsedSeconds(now);
                s.accumulatedSeconds = "pomodoro".equals(s.mode)
                    ? Math.min(s.durationSeconds, elapsed)
                    : elapsed;
                s.status = "paused";
                s.startedAtMs = 0L;
                s.targetEndAtMs = 0L;
            }
            s.overlayEnabled = false;
            s.updatedAtMs = now;
            TimerStateStore.save(context, s);
            cancelAlarm(context);
            SpaceTimerService.stopService(context);
            broadcastStateChanged(context);
        }
    }

    public static void handleCompletion(Context ctx, long nowMs) {
        TimerSnapshot s = TimerStateStore.load(ctx);
        if (!"pomodoro".equals(s.mode) || !"running".equals(s.status)) {
            return;
        }
        if (!s.isPomodoroExpired(nowMs)) {
            // Re-schedule in case of slight clock jitter
            scheduleAlarm(ctx, s);
            return;
        }

        String completionId = s.computeCompletionId();
        String completedPhase = s.phase;
        long focusSeconds = "focus".equals(completedPhase) ? s.durationSeconds : 0L;
        String subject = s.activeSubjectName;
        boolean allowNotif = s.notificationsEnabled;
        boolean allowSound = s.soundAlertsEnabled;

        s.status = "completed";
        s.accumulatedSeconds = s.durationSeconds;
        s.startedAtMs = 0L;
        s.targetEndAtMs = 0L;
        s.updatedAtMs = nowMs;
        s.pendingCompletionId = completionId;
        s.pendingCompletionPhase = completedPhase;
        s.pendingCompletionFocusSeconds = focusSeconds;
        s.pendingCompletionAtMs = nowMs;
        TimerStateStore.save(ctx, s);

        cancelAlarm(ctx);

        if (allowNotif) {
            SpaceTimerNotificationHelper.showCompletionNotification(
                ctx,
                completionId,
                completedPhase,
                subject,
                allowSound
            );
        }

        // Keep overlay updated if visible, otherwise dismiss ongoing foreground notification
        SpaceTimerService.syncService(ctx, s);
        broadcastStateChanged(ctx);
    }
}
