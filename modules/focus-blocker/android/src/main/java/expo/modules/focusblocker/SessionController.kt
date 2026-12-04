package expo.modules.focusblocker

import android.content.Context
import android.os.SystemClock

/** The only place a focus session is started, paused, resumed or ended. Every change is saved straight away. */
object SessionController {
  /** Called after every change, e.g. to tell JS. Set by FocusBlockerModule. */
  @Volatile var onChange: (() -> Unit)? = null

  @Synchronized
  fun start(context: Context, setId: String, setName: String, workMinutes: Int, breakMinutes: Int, laps: Int, blockMessages: Boolean) {
    val now = SystemClock.elapsedRealtime()
    val clock = SessionClock(setId, setName, workMinutes * 60_000L, breakMinutes * 60_000L, laps, blockMessages)
    clock.start(now)
    BlockerStore(context).session = clock.checkpoint(now)
    changed(context)
  }

  @Synchronized
  fun pause(context: Context) = mutate(context) { clock, now -> clock.pause(now) }

  @Synchronized
  fun resume(context: Context) = mutate(context) { clock, now -> clock.resume(now) }

  @Synchronized
  fun endEarly(context: Context) {
    val store = BlockerStore(context)
    val now = SystemClock.elapsedRealtime()
    val clock = store.sessionClock(now) ?: return
    store.appendEvent("session_ended_early", setName = clock.setName, lap = clock.phaseAt(now).lap)
    store.session = null
    changed(context)
  }

  /** Ends a finite session whose last work phase is over. Returns the set name if it did. */
  @Synchronized
  fun completeIfDone(context: Context): String? {
    val store = BlockerStore(context)
    val now = SystemClock.elapsedRealtime()
    val clock = store.sessionClock(now) ?: return null
    if (clock.phaseAt(now).phase != Phase.DONE) return null
    store.appendEvent("session_completed", setName = clock.setName, lap = clock.laps)
    store.session = null
    changed(context)
    return clock.setName
  }

  /** Saves the clock so a reboot loses at most one checkpoint interval. */
  @Synchronized
  fun checkpoint(context: Context) {
    val store = BlockerStore(context)
    val now = SystemClock.elapsedRealtime()
    val clock = store.sessionClock(now) ?: return
    store.session = clock.checkpoint(now)
  }

  private fun mutate(context: Context, change: (SessionClock, Long) -> Unit) {
    val store = BlockerStore(context)
    val now = SystemClock.elapsedRealtime()
    val clock = store.sessionClock(now) ?: return
    change(clock, now)
    store.session = clock.checkpoint(now)
    changed(context)
  }

  private fun changed(context: Context) {
    FocusTimerService.sync(context)
    BlockerAccessibilityService.instance?.refresh()
    onChange?.invoke()
  }
}
