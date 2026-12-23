package app.space.study.timer;

import com.getcapacitor.JSObject;

/**
 * Authoritative timestamp-based timer state persisted natively in SharedPreferences
 * and synchronized between the Android Service, floating overlay, AlarmManager receiver,
 * and Capacitor JS layer.
 */
public final class TimerSnapshot {
    public String mode = "pomodoro"; // "pomodoro" | "stopwatch"
    public String phase = "focus"; // "focus" | "shortBreak" | "longBreak"
    public String status = "idle"; // "idle" | "running" | "paused" | "completed"
    public long durationSeconds = 3000;
    public double accumulatedSeconds = 0.0;
    public long startedAtMs = 0L; // 0 means null / not running
    public long targetEndAtMs = 0L; // exact epoch ms when running Pomodoro finishes
    public int pomodoroCycle = 1;
    public int cyclesBeforeLongBreak = 3;
    public String activeTopic = "";
    public String activeSubjectName = "";
    public String sessionStartedAtIso = "";
    public boolean overlayEnabled = false;
    public boolean notificationsEnabled = true;
    public boolean soundAlertsEnabled = true;
    public long updatedAtMs = 0L;

    // Deduplication and hand-off to JS layer so sessions & alerts are never duplicated
    public String pendingCompletionId = "";
    public String pendingCompletionPhase = "";
    public long pendingCompletionFocusSeconds = 0L;
    public long pendingCompletionAtMs = 0L;
    public String lastNotifiedCompletionId = "";

    public TimerSnapshot copy() {
        TimerSnapshot c = new TimerSnapshot();
        c.mode = this.mode;
        c.phase = this.phase;
        c.status = this.status;
        c.durationSeconds = this.durationSeconds;
        c.accumulatedSeconds = this.accumulatedSeconds;
        c.startedAtMs = this.startedAtMs;
        c.targetEndAtMs = this.targetEndAtMs;
        c.pomodoroCycle = this.pomodoroCycle;
        c.cyclesBeforeLongBreak = this.cyclesBeforeLongBreak;
        c.activeTopic = this.activeTopic;
        c.activeSubjectName = this.activeSubjectName;
        c.sessionStartedAtIso = this.sessionStartedAtIso;
        c.overlayEnabled = this.overlayEnabled;
        c.notificationsEnabled = this.notificationsEnabled;
        c.soundAlertsEnabled = this.soundAlertsEnabled;
        c.updatedAtMs = this.updatedAtMs;
        c.pendingCompletionId = this.pendingCompletionId;
        c.pendingCompletionPhase = this.pendingCompletionPhase;
        c.pendingCompletionFocusSeconds = this.pendingCompletionFocusSeconds;
        c.pendingCompletionAtMs = this.pendingCompletionAtMs;
        c.lastNotifiedCompletionId = this.lastNotifiedCompletionId;
        return c;
    }

    public double computeElapsedSeconds(long nowMs) {
        if ("running".equals(status) && startedAtMs > 0L) {
            double delta = Math.max(0.0, (nowMs - startedAtMs) / 1000.0);
            return accumulatedSeconds + delta;
        }
        return accumulatedSeconds;
    }

    public long computeDisplaySeconds(long nowMs) {
        double elapsed = computeElapsedSeconds(nowMs);
        if ("stopwatch".equals(mode)) {
            return (long) Math.floor(elapsed);
        }
        double remaining = Math.max(0.0, durationSeconds - elapsed);
        return (long) Math.ceil(remaining - 0.001);
    }

    public boolean isPomodoroExpired(long nowMs) {
        return "pomodoro".equals(mode)
            && "running".equals(status)
            && computeElapsedSeconds(nowMs) >= durationSeconds;
    }

    public String computeCompletionId() {
        String anchor = (sessionStartedAtIso != null && !sessionStartedAtIso.isEmpty())
            ? sessionStartedAtIso
            : String.valueOf(startedAtMs);
        return anchor + "_" + phase + "_" + pomodoroCycle;
    }

    public String getPhaseDisplayLabel() {
        if ("stopwatch".equals(mode)) {
            return "STOPWATCH";
        }
        if ("shortBreak".equals(phase)) {
            return "SHORT BREAK";
        }
        if ("longBreak".equals(phase)) {
            return "LONG BREAK";
        }
        if (activeSubjectName != null && !activeSubjectName.trim().isEmpty()) {
            return activeSubjectName.trim().toUpperCase();
        }
        return "FOCUS";
    }

    public static String formatClock(long totalSeconds) {
        long safe = Math.max(0L, totalSeconds);
        long h = safe / 3600L;
        long m = (safe % 3600L) / 60L;
        long s = safe % 60L;
        if (h > 0L) {
            return String.format("%d:%02d:%02d", h, m, s);
        }
        return String.format("%02d:%02d", m, s);
    }

    public JSObject toJSObject() {
        JSObject obj = new JSObject();
        obj.put("mode", mode);
        obj.put("phase", phase);
        obj.put("status", status);
        obj.put("durationSeconds", durationSeconds);
        obj.put("accumulatedSeconds", accumulatedSeconds);
        obj.put("startedAtMs", startedAtMs > 0L ? startedAtMs : JSObject.NULL);
        obj.put("targetEndAtMs", targetEndAtMs > 0L ? targetEndAtMs : JSObject.NULL);
        obj.put("pomodoroCycle", pomodoroCycle);
        obj.put("cyclesBeforeLongBreak", cyclesBeforeLongBreak);
        obj.put("activeTopic", activeTopic != null ? activeTopic : "");
        obj.put("activeSubjectName", activeSubjectName != null ? activeSubjectName : "");
        obj.put("sessionStartedAtIso", sessionStartedAtIso != null ? sessionStartedAtIso : "");
        obj.put("overlayEnabled", overlayEnabled);
        obj.put("notificationsEnabled", notificationsEnabled);
        obj.put("soundAlertsEnabled", soundAlertsEnabled);
        obj.put("updatedAtMs", updatedAtMs);
        obj.put("pendingCompletionId", pendingCompletionId != null ? pendingCompletionId : "");
        obj.put("pendingCompletionPhase", pendingCompletionPhase != null ? pendingCompletionPhase : "");
        obj.put("pendingCompletionFocusSeconds", pendingCompletionFocusSeconds);
        obj.put("pendingCompletionAtMs", pendingCompletionAtMs > 0L ? pendingCompletionAtMs : JSObject.NULL);
        return obj;
    }
}
