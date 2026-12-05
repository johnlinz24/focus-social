package expo.modules.focusblocker

import android.Manifest
import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.app.Service
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.content.pm.ServiceInfo
import android.os.Build
import android.os.Handler
import android.os.IBinder
import android.os.Looper
import android.os.SystemClock
import androidx.core.app.NotificationCompat
import androidx.core.app.NotificationManagerCompat
import androidx.core.content.ContextCompat

/**
 * Foreground service that exists while a focus session does: the pinned countdown notification, a vibration and an
 * alert at each phase change, checkpoints every 30 s, and the end of a finite session. Blocking itself is decided by
 * the accessibility service from the saved clock, so it stays right even if this service is late.
 */
class FocusTimerService : Service() {
  private val handler = Handler(Looper.getMainLooper())
  private lateinit var store: BlockerStore
  private var lastPhase: Pair<Phase, Int>? = null
  private val tick = Runnable { onTick() }

  override fun onBind(intent: Intent?): IBinder? = null

  override fun onCreate() {
    super.onCreate()
    store = BlockerStore(this)
    createChannels(this)
  }

  override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
    val clock = store.sessionClock(SystemClock.elapsedRealtime())
    if (clock == null) {
      stopForegroundCompat()
      stopSelf()
      return START_NOT_STICKY
    }
    startForegroundCompat(buildOngoing(clock))
    onTick()
    return START_STICKY
  }

  override fun onDestroy() {
    handler.removeCallbacksAndMessages(null)
    super.onDestroy()
  }

  private fun onTick() {
    handler.removeCallbacks(tick)
    SessionController.completeIfDone(this)?.let { name ->
      notifyPhase("Finished $name", "Everything is back to your normal rules.")
      return // completeIfDone -> sync() stops the service
    }
    val now = SystemClock.elapsedRealtime()
    val clock = store.sessionClock(now) ?: return stopSelf()
    SessionController.checkpoint(this)
    val info = clock.phaseAt(now)
    val phase = info.phase to info.lap
    if (lastPhase != null && lastPhase != phase) {
      val body = if (info.phase == Phase.BREAK) "Nothing is blocked until ${SessionText.clockTime(System.currentTimeMillis() + info.remainingMs)}."
      else "Blocking is back on."
      notifyPhase(SessionText.title(clock.setName, info, clock.laps), body)
      BlockerAccessibilityService.instance?.refresh()
    }
    if (lastPhase != phase) NotificationManagerCompat.from(this).notifyIfAllowed(ID_ONGOING, buildOngoing(clock))
    lastPhase = phase

    if (!isAccessibilityEnabled(this)) {
      notifyAlert(ID_BLOCKER_OFF, "Blocker is off", "Focus Social can't block anything until you turn its accessibility service back on.")
    } else if (BlockerAccessibilityService.instance == null) {
      notifyAlert(ID_BLOCKER_OFF, "Blocker has stopped", "Turn Focus Social off and on again in Accessibility settings to restart it.")
    } else {
      NotificationManagerCompat.from(this).cancel(ID_BLOCKER_OFF)
    }

    val delay = if (clock.paused) CHECKPOINT_MS else minOf(CHECKPOINT_MS, info.remainingMs + 200)
    handler.postDelayed(tick, delay)
  }

  private fun buildOngoing(clock: SessionClock): Notification {
    val now = SystemClock.elapsedRealtime()
    val info = clock.phaseAt(now)
    val builder = NotificationCompat.Builder(this, CHANNEL_SESSION)
      .setSmallIcon(android.R.drawable.ic_lock_idle_alarm)
      .setContentTitle(SessionText.title(clock.setName, info, clock.laps))
      .setOngoing(true)
      .setOnlyAlertOnce(true)
      .setCategory(NotificationCompat.CATEGORY_PROGRESS)
      .setContentIntent(openAppIntent(this))
    if (clock.paused) {
      builder.setContentText("Paused. ${SessionText.timeLeft(info.remainingMs)} left in this phase.").setShowWhen(false)
    } else {
      builder.setWhen(System.currentTimeMillis() + info.remainingMs)
        .setUsesChronometer(true)
        .setChronometerCountDown(true)
        .setShowWhen(true)
        .setContentText(if (info.phase == Phase.WORK) "Blocking is on" else "Nothing is blocked")
    }
    return builder.build()
  }

  /** A phase change: a silent notification, then the user's chosen sound and vibration. */
  private fun notifyPhase(title: String, text: String) {
    notifyAlert(ID_PHASE, title, text, CHANNEL_PHASE)
    AlertPlayer.play(this, store.alertStyle)
  }

  private fun notifyAlert(id: Int, title: String, text: String, channel: String = CHANNEL_ALERTS) {
    val n = NotificationCompat.Builder(this, channel)
      .setSmallIcon(android.R.drawable.ic_lock_idle_alarm)
      .setContentTitle(title)
      .setContentText(text)
      .setPriority(NotificationCompat.PRIORITY_HIGH)
      .setAutoCancel(true)
      .setContentIntent(openAppIntent(this))
      .build()
    NotificationManagerCompat.from(this).notifyIfAllowed(id, n)
  }

  private fun startForegroundCompat(n: Notification) {
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.UPSIDE_DOWN_CAKE) {
      startForeground(ID_ONGOING, n, ServiceInfo.FOREGROUND_SERVICE_TYPE_SPECIAL_USE)
    } else {
      startForeground(ID_ONGOING, n)
    }
  }

  private fun stopForegroundCompat() = stopForeground(STOP_FOREGROUND_REMOVE)

  private fun NotificationManagerCompat.notifyIfAllowed(id: Int, n: Notification) {
    if (ContextCompat.checkSelfPermission(this@FocusTimerService, Manifest.permission.POST_NOTIFICATIONS) == PackageManager.PERMISSION_GRANTED) {
      notify(id, n)
    }
  }

  companion object {
    private const val CHANNEL_SESSION = "focus_session"
    private const val CHANNEL_ALERTS = "focus_alerts"
    private const val CHANNEL_PHASE = "focus_phase"
    private const val ID_ONGOING = 4100
    private const val ID_PHASE = 4101
    private const val ID_BLOCKER_OFF = 4102
    private const val CHECKPOINT_MS = 30_000L

    /** Starts the service when a session exists, stops it when none does. */
    fun sync(context: Context) {
      val intent = Intent(context, FocusTimerService::class.java)
      if (BlockerStore(context).session != null) {
        ContextCompat.startForegroundService(context, intent)
      } else {
        context.stopService(intent)
        NotificationManagerCompat.from(context).cancel(ID_ONGOING)
      }
    }

    fun createChannels(context: Context) {
      val nm = context.getSystemService(NotificationManager::class.java)
      nm.createNotificationChannel(NotificationChannel(CHANNEL_SESSION, "Focus session", NotificationManager.IMPORTANCE_LOW))
      nm.createNotificationChannel(NotificationChannel(CHANNEL_ALERTS, "Blocker warnings", NotificationManager.IMPORTANCE_HIGH))
      // Silent: the sound and vibration come from the "Timer alert" setting (AlertPlayer), which a channel can't follow.
      nm.createNotificationChannel(
        NotificationChannel(CHANNEL_PHASE, "Timer finished", NotificationManager.IMPORTANCE_HIGH).apply {
          setSound(null, null)
          enableVibration(false)
        },
      )
    }

    fun openAppIntent(context: Context): PendingIntent? {
      val launch = context.packageManager.getLaunchIntentForPackage(context.packageName) ?: return null
      return PendingIntent.getActivity(context, 0, launch, PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT)
    }
  }
}
