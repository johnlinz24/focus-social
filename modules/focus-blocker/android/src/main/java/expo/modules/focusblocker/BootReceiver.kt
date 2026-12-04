package expo.modules.focusblocker

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent

/** Brings a running focus session back after a reboot (the clock resumes from its last checkpoint). */
class BootReceiver : BroadcastReceiver() {
  override fun onReceive(context: Context, intent: Intent) {
    if (intent.action != Intent.ACTION_BOOT_COMPLETED) return
    val store = BlockerStore(context)
    if (store.session == null) return
    store.sessionClock(android.os.SystemClock.elapsedRealtime()) // re-bases and saves the clock for the new boot
    FocusTimerService.sync(context)
  }
}
