package app.space.study.timer;

import android.content.Context;
import android.content.SharedPreferences;

/**
 * Persistent SharedPreferences store for SPACE native timer state and floating overlay coordinates.
 * Guarantees accurate recovery after screen locks, app minimization, and Android process termination.
 */
public final class TimerStateStore {
    private static final String PREFS_NAME = "space_native_timer_prefs";

    private static final String K_MODE = "mode";
    private static final String K_PHASE = "phase";
    private static final String K_STATUS = "status";
    private static final String K_DURATION_SEC = "duration_seconds";
    private static final String K_ACCUMULATED_SEC = "accumulated_seconds";
    private static final String K_STARTED_AT_MS = "started_at_ms";
    private static final String K_TARGET_END_AT_MS = "target_end_at_ms";
    private static final String K_CYCLE = "pomodoro_cycle";
    private static final String K_CYCLES_TARGET = "cycles_before_long_break";
    private static final String K_TOPIC = "active_topic";
    private static final String K_SUBJECT = "active_subject_name";
    private static final String K_SESSION_START_ISO = "session_started_at_iso";
    private static final String K_OVERLAY_ENABLED = "overlay_enabled";
    private static final String K_NOTIF_ENABLED = "notifications_enabled";
    private static final String K_SOUND_ENABLED = "sound_alerts_enabled";
    private static final String K_UPDATED_AT_MS = "updated_at_ms";

    private static final String K_PENDING_COMP_ID = "pending_completion_id";
    private static final String K_PENDING_COMP_PHASE = "pending_completion_phase";
    private static final String K_PENDING_COMP_SECS = "pending_completion_focus_seconds";
    private static final String K_PENDING_COMP_AT_MS = "pending_completion_at_ms";
    private static final String K_LAST_NOTIFIED_ID = "last_notified_completion_id";

    private static final String K_OVERLAY_X = "overlay_pos_x";
    private static final String K_OVERLAY_Y = "overlay_pos_y";

    private TimerStateStore() {}

    private static SharedPreferences prefs(Context ctx) {
        return ctx.getApplicationContext().getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
    }

    public static synchronized TimerSnapshot load(Context ctx) {
        SharedPreferences p = prefs(ctx);
        TimerSnapshot s = new TimerSnapshot();
        s.mode = p.getString(K_MODE, "pomodoro");
        s.phase = p.getString(K_PHASE, "focus");
        s.status = p.getString(K_STATUS, "idle");
        s.durationSeconds = p.getLong(K_DURATION_SEC, 3000L);
        s.accumulatedSeconds = Double.longBitsToDouble(
            p.getLong(K_ACCUMULATED_SEC, Double.doubleToRawLongBits(0.0))
        );
        s.startedAtMs = p.getLong(K_STARTED_AT_MS, 0L);
        s.targetEndAtMs = p.getLong(K_TARGET_END_AT_MS, 0L);
        s.pomodoroCycle = p.getInt(K_CYCLE, 1);
        s.cyclesBeforeLongBreak = p.getInt(K_CYCLES_TARGET, 3);
        s.activeTopic = p.getString(K_TOPIC, "");
        s.activeSubjectName = p.getString(K_SUBJECT, "");
        s.sessionStartedAtIso = p.getString(K_SESSION_START_ISO, "");
        s.overlayEnabled = p.getBoolean(K_OVERLAY_ENABLED, false);
        s.notificationsEnabled = p.getBoolean(K_NOTIF_ENABLED, true);
        s.soundAlertsEnabled = p.getBoolean(K_SOUND_ENABLED, true);
        s.updatedAtMs = p.getLong(K_UPDATED_AT_MS, 0L);

        s.pendingCompletionId = p.getString(K_PENDING_COMP_ID, "");
        s.pendingCompletionPhase = p.getString(K_PENDING_COMP_PHASE, "");
        s.pendingCompletionFocusSeconds = p.getLong(K_PENDING_COMP_SECS, 0L);
        s.pendingCompletionAtMs = p.getLong(K_PENDING_COMP_AT_MS, 0L);
        s.lastNotifiedCompletionId = p.getString(K_LAST_NOTIFIED_ID, "");
        return s;
    }

    public static synchronized void save(Context ctx, TimerSnapshot s) {
        if ("running".equals(s.status) && "pomodoro".equals(s.mode) && s.startedAtMs > 0L) {
            long remainingMs = Math.max(0L, (long) ((s.durationSeconds - s.accumulatedSeconds) * 1000.0));
            s.targetEndAtMs = s.startedAtMs + remainingMs;
        } else {
            s.targetEndAtMs = 0L;
        }

        prefs(ctx).edit()
            .putString(K_MODE, s.mode)
            .putString(K_PHASE, s.phase)
            .putString(K_STATUS, s.status)
            .putLong(K_DURATION_SEC, s.durationSeconds)
            .putLong(K_ACCUMULATED_SEC, Double.doubleToRawLongBits(s.accumulatedSeconds))
            .putLong(K_STARTED_AT_MS, s.startedAtMs)
            .putLong(K_TARGET_END_AT_MS, s.targetEndAtMs)
            .putInt(K_CYCLE, s.pomodoroCycle)
            .putInt(K_CYCLES_TARGET, s.cyclesBeforeLongBreak)
            .putString(K_TOPIC, s.activeTopic != null ? s.activeTopic : "")
            .putString(K_SUBJECT, s.activeSubjectName != null ? s.activeSubjectName : "")
            .putString(K_SESSION_START_ISO, s.sessionStartedAtIso != null ? s.sessionStartedAtIso : "")
            .putBoolean(K_OVERLAY_ENABLED, s.overlayEnabled)
            .putBoolean(K_NOTIF_ENABLED, s.notificationsEnabled)
            .putBoolean(K_SOUND_ENABLED, s.soundAlertsEnabled)
            .putLong(K_UPDATED_AT_MS, s.updatedAtMs)
            .putString(K_PENDING_COMP_ID, s.pendingCompletionId != null ? s.pendingCompletionId : "")
            .putString(K_PENDING_COMP_PHASE, s.pendingCompletionPhase != null ? s.pendingCompletionPhase : "")
            .putLong(K_PENDING_COMP_SECS, s.pendingCompletionFocusSeconds)
            .putLong(K_PENDING_COMP_AT_MS, s.pendingCompletionAtMs)
            .putString(K_LAST_NOTIFIED_ID, s.lastNotifiedCompletionId != null ? s.lastNotifiedCompletionId : "")
            .apply();
    }

    public static synchronized int getOverlayX(Context ctx, int defaultX) {
        return prefs(ctx).getInt(K_OVERLAY_X, defaultX);
    }

    public static synchronized int getOverlayY(Context ctx, int defaultY) {
        return prefs(ctx).getInt(K_OVERLAY_Y, defaultY);
    }

    public static synchronized void saveOverlayPosition(Context ctx, int x, int y) {
        prefs(ctx).edit()
            .putInt(K_OVERLAY_X, x)
            .putInt(K_OVERLAY_Y, y)
            .apply();
    }
}
