package app.space.study.timer;

import android.Manifest;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.graphics.Color;
import android.media.AudioAttributes;
import android.media.RingtoneManager;
import android.os.Build;
import androidx.core.app.NotificationCompat;
import androidx.core.content.ContextCompat;

/**
 * Manages Android notification channels, ongoing foreground service timer notification
 * with live Pause/Resume/Close controls, and deduplicated session completion notifications.
 */
public final class SpaceTimerNotificationHelper {
    public static final String CHANNEL_ONGOING_ID = "space_timer_ongoing";
    public static final String CHANNEL_ALERTS_ID = "space_timer_alerts";

    public static final int NOTIFICATION_ONGOING_ID = 4101;
    public static final int NOTIFICATION_COMPLETE_ID = 4102;

    private SpaceTimerNotificationHelper() {}

    public static void ensureChannels(Context ctx) {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) return;
        NotificationManager nm = (NotificationManager) ctx.getSystemService(Context.NOTIFICATION_SERVICE);
        if (nm == null) return;

        NotificationChannel ongoing = new NotificationChannel(
            CHANNEL_ONGOING_ID,
            "Active Focus Timer",
            NotificationManager.IMPORTANCE_LOW
        );
        ongoing.setDescription("Shows your running or paused SPACE focus timer with quick controls.");
        ongoing.setShowBadge(false);
        ongoing.setSound(null, null);
        ongoing.enableVibration(false);
        nm.createNotificationChannel(ongoing);

        NotificationChannel alerts = new NotificationChannel(
            CHANNEL_ALERTS_ID,
            "Timer Completion Alerts",
            NotificationManager.IMPORTANCE_HIGH
        );
        alerts.setDescription("Notifies you when a focus session or break finishes.");
        alerts.enableLights(true);
        alerts.setLightColor(Color.parseColor("#9FE03A"));
        alerts.enableVibration(true);
        alerts.setVibrationPattern(new long[]{0L, 220L, 120L, 220L});
        AudioAttributes attrs = new AudioAttributes.Builder()
            .setUsage(AudioAttributes.USAGE_NOTIFICATION_EVENT)
            .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION)
            .build();
        alerts.setSound(RingtoneManager.getDefaultUri(RingtoneManager.TYPE_NOTIFICATION), attrs);
        nm.createNotificationChannel(alerts);
    }

    public static boolean hasNotificationPermission(Context ctx) {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            return ContextCompat.checkSelfPermission(ctx, Manifest.permission.POST_NOTIFICATIONS)
                == PackageManager.PERMISSION_GRANTED;
        }
        return true;
    }

    public static Intent buildLaunchIntent(Context ctx) {
        Intent launch = ctx.getPackageManager().getLaunchIntentForPackage(ctx.getPackageName());
        if (launch == null) {
            launch = new Intent(Intent.ACTION_MAIN);
            launch.addCategory(Intent.CATEGORY_LAUNCHER);
            launch.setPackage(ctx.getPackageName());
        }
        launch.addFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP | Intent.FLAG_ACTIVITY_CLEAR_TOP);
        return launch;
    }

    public static Notification buildOngoingNotification(Context ctx, TimerSnapshot s, long nowMs) {
        ensureChannels(ctx);
        PendingIntent contentIntent = PendingIntent.getActivity(
            ctx,
            100,
            buildLaunchIntent(ctx),
            PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
        );

        boolean isRunning = "running".equals(s.status);
        long displaySec = s.computeDisplaySeconds(nowMs);
        String clockText = TimerSnapshot.formatClock(displaySec);
        String title = s.getPhaseDisplayLabel() + " · " + clockText;
        String subtitle;
        if (isRunning) {
            subtitle = (s.activeTopic != null && !s.activeTopic.isEmpty())
                ? s.activeTopic
                : "Timer running in background";
        } else {
            subtitle = "Paused · Tap Resume to continue";
        }

        NotificationCompat.Builder builder = new NotificationCompat.Builder(ctx, CHANNEL_ONGOING_ID)
            .setSmallIcon(R.drawable.ic_timer_notif)
            .setContentTitle(title)
            .setContentText(subtitle)
            .setColor(Color.parseColor("#9FE03A"))
            .setContentIntent(contentIntent)
            .setOngoing(isRunning)
            .setOnlyAlertOnce(true)
            .setSilent(true)
            .setCategory(NotificationCompat.CATEGORY_PROGRESS)
            .setVisibility(NotificationCompat.VISIBILITY_PUBLIC);

        if (isRunning) {
            Intent pauseIntent = new Intent(ctx, TimerCompletionReceiver.class);
            pauseIntent.setAction(TimerCompletionReceiver.ACTION_PAUSE);
            PendingIntent pausePi = PendingIntent.getBroadcast(
                ctx, 101, pauseIntent, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
            );
            builder.addAction(R.drawable.ic_overlay_pause, "Pause", pausePi);
        } else {
            Intent resumeIntent = new Intent(ctx, TimerCompletionReceiver.class);
            resumeIntent.setAction(TimerCompletionReceiver.ACTION_RESUME);
            PendingIntent resumePi = PendingIntent.getBroadcast(
                ctx, 102, resumeIntent, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
            );
            builder.addAction(R.drawable.ic_overlay_play, "Resume", resumePi);
        }

        Intent stopIntent = new Intent(ctx, TimerCompletionReceiver.class);
        stopIntent.setAction(TimerCompletionReceiver.ACTION_CLOSE_SERVICE);
        PendingIntent stopPi = PendingIntent.getBroadcast(
            ctx, 103, stopIntent, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
        );
        builder.addAction(R.drawable.ic_overlay_close, "Close", stopPi);

        return builder.build();
    }

    /**
     * Posts a high-priority session completion notification with strict deduplication by completionId.
     */
    public static void showCompletionNotification(
        Context ctx,
        String completionId,
        String completedPhase,
        String subjectName,
        boolean allowSound
    ) {
        if (!hasNotificationPermission(ctx)) return;
        TimerSnapshot current = TimerStateStore.load(ctx);
        if (completionId != null && !completionId.isEmpty() && completionId.equals(current.lastNotifiedCompletionId)) {
            // Already notified for this exact session completion
            return;
        }
        ensureChannels(ctx);

        String title;
        String body;
        if ("shortBreak".equals(completedPhase)) {
            title = "Short Break Complete";
            body = "Ready to jump back into your next focus session?";
        } else if ("longBreak".equals(completedPhase)) {
            title = "Long Break Complete";
            body = "Rest finished. Start a fresh Pomodoro cycle when ready.";
        } else {
            title = "Focus Session Complete";
            body = (subjectName != null && !subjectName.trim().isEmpty())
                ? "Completed " + subjectName.trim() + " focus session. Time for a break."
                : "Great work. Time to take a break.";
        }

        PendingIntent contentIntent = PendingIntent.getActivity(
            ctx,
            200,
            buildLaunchIntent(ctx),
            PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
        );

        NotificationCompat.Builder builder = new NotificationCompat.Builder(ctx, CHANNEL_ALERTS_ID)
            .setSmallIcon(R.drawable.ic_timer_notif)
            .setContentTitle(title)
            .setContentText(body)
            .setColor(Color.parseColor("#9FE03A"))
            .setContentIntent(contentIntent)
            .setAutoCancel(true)
            .setPriority(NotificationCompat.PRIORITY_HIGH)
            .setCategory(NotificationCompat.CATEGORY_ALARM)
            .setVisibility(NotificationCompat.VISIBILITY_PUBLIC);

        if (!allowSound) {
            builder.setSilent(true);
        }

        NotificationManager nm = (NotificationManager) ctx.getSystemService(Context.NOTIFICATION_SERVICE);
        if (nm != null) {
            nm.notify(NOTIFICATION_COMPLETE_ID, builder.build());
            current.lastNotifiedCompletionId = completionId != null ? completionId : "";
            TimerStateStore.save(ctx, current);
        }
    }

    public static void cancelOngoing(Context ctx) {
        NotificationManager nm = (NotificationManager) ctx.getSystemService(Context.NOTIFICATION_SERVICE);
        if (nm != null) {
            nm.cancel(NOTIFICATION_ONGOING_ID);
        }
    }
}
