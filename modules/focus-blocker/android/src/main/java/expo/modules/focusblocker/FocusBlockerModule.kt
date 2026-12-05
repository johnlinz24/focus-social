package expo.modules.focusblocker

import android.content.Context
import android.content.Intent
import android.net.Uri
import android.os.PowerManager
import android.os.SystemClock
import android.provider.Settings
import androidx.core.app.NotificationManagerCompat
import expo.modules.kotlin.exception.Exceptions
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

class FocusBlockerModule : Module() {
  private val context: Context
    get() = appContext.reactContext ?: throw Exceptions.ReactContextLost()

  override fun definition() = ModuleDefinition {
    Name("FocusBlocker")

    Events("onStatusChange")

    OnCreate {
      SessionController.onChange = { runCatching { sendEvent("onStatusChange", status()) } }
    }

    OnDestroy {
      SessionController.onChange = null
    }

    Function("setPolicy") { json: String ->
      Policy.parse(json) // reject a policy native can't read, instead of silently blocking nothing
      BlockerStore(context).policyJson = json
      BlockerAccessibilityService.instance?.refresh()
    }

    Function("getStatus") { status() }

    Function("startSession") { setId: String, setName: String, workMinutes: Int, breakMinutes: Int, laps: Int, blockMessages: Boolean ->
      SessionController.start(context, setId, setName, workMinutes, breakMinutes, laps, blockMessages)
    }

    Function("pauseSession") { SessionController.pause(context) }
    Function("resumeSession") { SessionController.resume(context) }
    Function("endSessionEarly") { SessionController.endEarly(context) }

    Function("setAlertStyle") { sound: String, vibration: String ->
      BlockerStore(context).alertStyle = AlertStyle.of(sound, vibration)
    }

    /** Plays the saved "Timer alert" once, so the user can hear what they picked. */
    Function("testAlert") { AlertPlayer.play(context, BlockerStore(context).alertStyle) }

    Function("drainEvents") {
      BlockerStore(context).drainEvents().map { e ->
        mapOf(
          "id" to e.getString("id"),
          "type" to e.getString("type"),
          "sectionId" to e.optStringOrNull("sectionId"),
          "note" to e.optStringOrNull("note"),
          "setName" to e.optStringOrNull("setName"),
          "lap" to (if (e.isNull("lap")) null else e.getInt("lap")),
          "at" to e.getLong("at").toDouble(),
        )
      }
    }

    Function("openAccessibilitySettings") {
      context.startActivity(Intent(Settings.ACTION_ACCESSIBILITY_SETTINGS).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))
    }

    Function("openAppInfo") {
      context.startActivity(
        Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.parse("package:${context.packageName}"))
          .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK),
      )
    }

    Function("openBatterySettings") {
      // Android's own "Let app always run in background?" question for this app; the full list if a phone refuses it.
      val ask = Intent(Settings.ACTION_REQUEST_IGNORE_BATTERY_OPTIMIZATIONS, Uri.parse("package:${context.packageName}"))
        .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
      runCatching { context.startActivity(ask) }.onFailure {
        context.startActivity(Intent(Settings.ACTION_IGNORE_BATTERY_OPTIMIZATION_SETTINGS).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))
      }
    }
  }

  private fun status(): Map<String, Any?> {
    val ctx = context
    val now = SystemClock.elapsedRealtime()
    val store = BlockerStore(ctx)
    val clock = store.sessionClock(now)
    return mapOf(
      "accessibilityEnabled" to isAccessibilityEnabled(ctx),
      "blockerRunning" to (BlockerAccessibilityService.instance != null),
      "notificationsGranted" to NotificationManagerCompat.from(ctx).areNotificationsEnabled(),
      "batteryUnrestricted" to ctx.getSystemService(PowerManager::class.java).isIgnoringBatteryOptimizations(ctx.packageName),
      "nowMs" to now.toDouble(),
      "alertSound" to store.alertStyle.sound.id,
      "alertVibration" to store.alertStyle.vibration.id,
      "session" to clock?.let {
        val p = it.checkpoint(now)
        mapOf(
          "setId" to p.setId, "setName" to p.setName,
          "workMs" to p.workMs.toDouble(), "breakMs" to p.breakMs.toDouble(), "laps" to p.laps,
          "activeElapsedMs" to p.activeElapsedMs.toDouble(), "capturedAtMs" to p.capturedAtElapsed.toDouble(),
          "paused" to p.paused, "blockMessages" to p.blockMessages,
        )
      },
    )
  }
}
