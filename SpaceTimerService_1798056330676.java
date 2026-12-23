package app.space.study.timer;

import android.annotation.SuppressLint;
import android.app.Notification;
import android.app.Service;
import android.content.Context;
import android.content.Intent;
import android.content.pm.ServiceInfo;
import android.graphics.Color;
import android.graphics.PixelFormat;
import android.os.Build;
import android.os.Handler;
import android.os.IBinder;
import android.os.Looper;
import android.provider.Settings;
import android.util.DisplayMetrics;
import android.view.Gravity;
import android.view.LayoutInflater;
import android.view.MotionEvent;
import android.view.View;
import android.view.WindowManager;
import android.widget.ImageButton;
import android.widget.TextView;
import androidx.annotation.Nullable;
import androidx.core.content.ContextCompat;

/**
 * Genuine native Android Foreground Service that maintains:
 * 1) Accurate wall-clock background timer tracking and ongoing notification controls.
 * 2) Draggable SYSTEM_ALERT_WINDOW floating overlay visible over other apps with Pause/Resume/Close.
 */
public class SpaceTimerService extends Service {
    public static final String ACTION_SYNC = "app.space.study.timer.SERVICE_SYNC";
    public static final String ACTION_STOP = "app.space.study.timer.SERVICE_STOP";

    private WindowManager windowManager;
    private View overlayView;
    private WindowManager.LayoutParams overlayParams;
    private TextView overlayLabel;
    private TextView overlayTime;
    private View overlayDot;
    private ImageButton overlayToggleBtn;

    private final Handler handler = new Handler(Looper.getMainLooper());
    private boolean isForeground = false;

    private final Runnable tickRunnable = new Runnable() {
        @Override
        public void run() {
            TimerSnapshot s = TimerStateStore.load(SpaceTimerService.this);
            long now = System.currentTimeMillis();

            if (s.isPomodoroExpired(now)) {
                TimerCompletionReceiver.handleCompletion(SpaceTimerService.this, now);
                s = TimerStateStore.load(SpaceTimerService.this);
            }

            updateUI(s, now);

            if ("running".equals(s.status)) {
                handler.postDelayed(this, 500L);
            }
        }
    };

    public static void syncService(Context ctx, TimerSnapshot s) {
        boolean shouldRun = "running".equals(s.status)
            || "paused".equals(s.status)
            || (s.overlayEnabled && Settings.canDrawOverlays(ctx));

        if (!shouldRun) {
            stopService(ctx);
            return;
        }

        Intent intent = new Intent(ctx, SpaceTimerService.class);
        intent.setAction(ACTION_SYNC);
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            try {
                ContextCompat.startForegroundService(ctx, intent);
            } catch (Exception ignored) {
                // On strict Android 12+ background restrictions, fallback safely
            }
        } else {
            ctx.startService(intent);
        }
    }

    public static void stopService(Context ctx) {
        Intent intent = new Intent(ctx, SpaceTimerService.class);
        intent.setAction(ACTION_STOP);
        ctx.stopService(intent);
        SpaceTimerNotificationHelper.cancelOngoing(ctx);
    }

    @Override
    public void onCreate() {
        super.onCreate();
        windowManager = (WindowManager) getSystemService(WINDOW_SERVICE);
        SpaceTimerNotificationHelper.ensureChannels(this);
    }

    @Override
    public int onStartCommand(Intent intent, int flags, int startId) {
        if (intent != null && ACTION_STOP.equals(intent.getAction())) {
            removeOverlay();
            stopForegroundCompat();
            stopSelf();
            return START_NOT_STICKY;
        }

        TimerSnapshot s = TimerStateStore.load(this);
        long now = System.currentTimeMillis();
        ensureForeground(s, now);
        updateUI(s, now);

        handler.removeCallbacks(tickRunnable);
        if ("running".equals(s.status)) {
            handler.postDelayed(tickRunnable, 500L);
        } else if (!s.overlayEnabled && !"paused".equals(s.status)) {
            removeOverlay();
            stopForegroundCompat();
            stopSelf();
            return START_NOT_STICKY;
        }

        return START_STICKY;
    }

    private void ensureForeground(TimerSnapshot s, long nowMs) {
        Notification notification = SpaceTimerNotificationHelper.buildOngoingNotification(this, s, nowMs);
        if (!isForeground) {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.UPSIDE_DOWN_CAKE) {
                startForeground(
                    SpaceTimerNotificationHelper.NOTIFICATION_ONGOING_ID,
                    notification,
                    ServiceInfo.FOREGROUND_SERVICE_TYPE_SPECIAL_USE
                );
            } else {
                startForeground(SpaceTimerNotificationHelper.NOTIFICATION_ONGOING_ID, notification);
            }
            isForeground = true;
        } else {
            android.app.NotificationManager nm =
                (android.app.NotificationManager) getSystemService(Context.NOTIFICATION_SERVICE);
            if (nm != null) {
                nm.notify(SpaceTimerNotificationHelper.NOTIFICATION_ONGOING_ID, notification);
            }
        }
    }

    private void stopForegroundCompat() {
        if (isForeground) {
            stopForeground(STOP_FOREGROUND_REMOVE);
            isForeground = false;
        }
    }

    private void updateUI(TimerSnapshot s, long nowMs) {
        // Update notification
        if (isForeground) {
            android.app.NotificationManager nm =
                (android.app.NotificationManager) getSystemService(Context.NOTIFICATION_SERVICE);
            if (nm != null) {
                nm.notify(
                    SpaceTimerNotificationHelper.NOTIFICATION_ONGOING_ID,
                    SpaceTimerNotificationHelper.buildOngoingNotification(this, s, nowMs)
                );
            }
        }

        // Show, update, or remove draggable system overlay window
        boolean canDraw = Settings.canDrawOverlays(this);
        if (s.overlayEnabled && canDraw) {
            if (overlayView == null) {
                createOverlay();
            }
            if (overlayView != null) {
                overlayLabel.setText(s.getPhaseDisplayLabel());
                overlayTime.setText(TimerSnapshot.formatClock(s.computeDisplaySeconds(nowMs)));

                boolean isRunning = "running".equals(s.status);
                overlayToggleBtn.setImageResource(
                    isRunning ? R.drawable.ic_overlay_pause : R.drawable.ic_overlay_play
                );
                overlayDot.setAlpha(isRunning ? 1.0f : 0.35f);
                if ("completed".equals(s.status)) {
                    overlayLabel.setTextColor(Color.parseColor("#FBBF24"));
                    overlayLabel.setText("DONE");
                } else {
                    overlayLabel.setTextColor(Color.parseColor("#9FE03A"));
                }
            }
        } else {
            removeOverlay();
        }
    }

    @SuppressLint("ClickableViewAccessibility")
    private void createOverlay() {
        if (windowManager == null) return;

        LayoutInflater inflater = LayoutInflater.from(this);
        overlayView = inflater.inflate(R.layout.floating_timer_overlay, null);
        overlayLabel = overlayView.findViewById(R.id.overlay_label);
        overlayTime = overlayView.findViewById(R.id.overlay_time);
        overlayDot = overlayView.findViewById(R.id.overlay_status_dot);
        overlayToggleBtn = overlayView.findViewById(R.id.overlay_btn_toggle);
        ImageButton closeBtn = overlayView.findViewById(R.id.overlay_btn_close);

        int layoutType = Build.VERSION.SDK_INT >= Build.VERSION_CODES.O
            ? WindowManager.LayoutParams.TYPE_APPLICATION_OVERLAY
            : WindowManager.LayoutParams.TYPE_PHONE;

        DisplayMetrics dm = getResources().getDisplayMetrics();
        int defaultX = Math.max(16, dm.widthPixels - (int) (240 * dm.density));
        int defaultY = Math.max(64, (int) (120 * dm.density));

        overlayParams = new WindowManager.LayoutParams(
            WindowManager.LayoutParams.WRAP_CONTENT,
            WindowManager.LayoutParams.WRAP_CONTENT,
            layoutType,
            WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE
                | WindowManager.LayoutParams.FLAG_LAYOUT_IN_SCREEN
                | WindowManager.LayoutParams.FLAG_HARDWARE_ACCELERATED,
            PixelFormat.TRANSLUCENT
        );
        overlayParams.gravity = Gravity.TOP | Gravity.START;
        overlayParams.x = TimerStateStore.getOverlayX(this, defaultX);
        overlayParams.y = TimerStateStore.getOverlayY(this, defaultY);

        // Smooth drag-to-move with tap-to-open-app detection
        overlayView.setOnTouchListener(new View.OnTouchListener() {
            private int initialX;
            private int initialY;
            private float touchX;
            private float touchY;
            private boolean moved;

            @Override
            public boolean onTouch(View v, MotionEvent event) {
                switch (event.getActionMasked()) {
                    case MotionEvent.ACTION_DOWN:
                        initialX = overlayParams.x;
                        initialY = overlayParams.y;
                        touchX = event.getRawX();
                        touchY = event.getRawY();
                        moved = false;
                        return true;
                    case MotionEvent.ACTION_MOVE:
                        int dx = (int) (event.getRawX() - touchX);
                        int dy = (int) (event.getRawY() - touchY);
                        if (Math.abs(dx) > 8 || Math.abs(dy) > 8) {
                            moved = true;
                        }
                        DisplayMetrics metrics = getResources().getDisplayMetrics();
                        int maxX = Math.max(0, metrics.widthPixels - v.getWidth());
                        int maxY = Math.max(0, metrics.heightPixels - v.getHeight());
                        overlayParams.x = Math.max(0, Math.min(maxX, initialX + dx));
                        overlayParams.y = Math.max(0, Math.min(maxY, initialY + dy));
                        try {
                            windowManager.updateViewLayout(overlayView, overlayParams);
                        } catch (IllegalArgumentException ignored) {}
                        return true;
                    case MotionEvent.ACTION_UP:
                        if (moved) {
                            TimerStateStore.saveOverlayPosition(
                                SpaceTimerService.this,
                                overlayParams.x,
                                overlayParams.y
                            );
                        } else {
                            // Tap opens SPACE app cleanly
                            Intent launch = SpaceTimerNotificationHelper.buildLaunchIntent(SpaceTimerService.this);
                            launch.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                            startActivity(launch);
                        }
                        return true;
                    default:
                        return false;
                }
            }
        });

        overlayToggleBtn.setOnClickListener(v -> {
            long now = System.currentTimeMillis();
            TimerSnapshot s = TimerStateStore.load(this);
            if ("running".equals(s.status)) {
                double elapsed = s.computeElapsedSeconds(now);
                s.accumulatedSeconds = "pomodoro".equals(s.mode)
                    ? Math.min(s.durationSeconds, elapsed)
                    : elapsed;
                s.status = "paused";
                s.startedAtMs = 0L;
                s.targetEndAtMs = 0L;
                s.updatedAtMs = now;
                TimerStateStore.save(this, s);
                TimerCompletionReceiver.cancelAlarm(this);
            } else {
                if ("completed".equals(s.status) || "idle".equals(s.status)) {
                    s.accumulatedSeconds = 0.0;
                    s.sessionStartedAtIso = java.time.Instant.ofEpochMilli(now).toString();
                }
                s.status = "running";
                s.startedAtMs = now;
                s.updatedAtMs = now;
                TimerStateStore.save(this, s);
                TimerCompletionReceiver.scheduleAlarm(this, s);
            }
            updateUI(s, now);
            handler.removeCallbacks(tickRunnable);
            if ("running".equals(s.status)) {
                handler.postDelayed(tickRunnable, 500L);
            }
            TimerCompletionReceiver.broadcastStateChanged(this);
        });

        closeBtn.setOnClickListener(v -> {
            TimerSnapshot s = TimerStateStore.load(this);
            s.overlayEnabled = false;
            s.updatedAtMs = System.currentTimeMillis();
            TimerStateStore.save(this, s);
            removeOverlay();
            TimerCompletionReceiver.broadcastStateChanged(this);
            if (!"running".equals(s.status) && !"paused".equals(s.status)) {
                stopForegroundCompat();
                stopSelf();
            }
        });

        try {
            windowManager.addView(overlayView, overlayParams);
        } catch (Exception ignored) {
            overlayView = null;
        }
    }

    private void removeOverlay() {
        if (windowManager != null && overlayView != null) {
            try {
                windowManager.removeView(overlayView);
            } catch (IllegalArgumentException ignored) {}
        }
        overlayView = null;
        overlayLabel = null;
        overlayTime = null;
        overlayDot = null;
        overlayToggleBtn = null;
    }

    @Override
    public void onDestroy() {
        handler.removeCallbacks(tickRunnable);
        removeOverlay();
        super.onDestroy();
    }

    @Nullable
    @Override
    public IBinder onBind(Intent intent) {
        return null;
    }
}
