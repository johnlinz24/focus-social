package expo.modules.focusblocker

enum class Phase { WORK, BREAK, DONE }

data class PhaseInfo(val phase: Phase, val lap: Int, val remainingMs: Long, val lastLap: Boolean)

/** What survives in storage between process deaths and reboots. */
data class Persisted(
  val setId: String,
  val setName: String,
  val workMs: Long,
  val breakMs: Long,
  val laps: Int,
  val blockMessages: Boolean,
  val activeElapsedMs: Long,
  val capturedAtElapsed: Long,
  val paused: Boolean,
)

/**
 * A focus session's clock in elapsedRealtime. Laps = work + break; `laps = 0` repeats until ended, otherwise the
 * session is DONE after the last lap's work phase. Same math as src/features/focus/phase.ts.
 */
class SessionClock(
  val setId: String,
  val setName: String,
  val workMs: Long,
  val breakMs: Long,
  val laps: Int,
  val blockMessages: Boolean,
) {
  /** Active time banked before the current run. */
  private var banked = 0L
  /** elapsedRealtime when the current run started; null while paused. */
  private var runningSince: Long? = null

  val paused: Boolean get() = runningSince == null

  fun start(nowElapsed: Long) {
    banked = 0L
    runningSince = nowElapsed
  }

  fun pause(nowElapsed: Long) {
    val since = runningSince ?: return
    banked += (nowElapsed - since).coerceAtLeast(0)
    runningSince = null
  }

  fun resume(nowElapsed: Long) {
    if (runningSince == null) runningSince = nowElapsed
  }

  fun activeElapsed(nowElapsed: Long): Long = banked + (runningSince?.let { (nowElapsed - it).coerceAtLeast(0) } ?: 0L)

  fun phaseAt(nowElapsed: Long): PhaseInfo {
    val elapsed = activeElapsed(nowElapsed)
    val lapMs = workMs + breakMs
    if (laps > 0 && elapsed >= laps * workMs + (laps - 1) * breakMs) {
      return PhaseInfo(Phase.DONE, laps, 0, true)
    }
    val index = elapsed / lapMs
    val into = elapsed - index * lapMs
    val lap = (index + 1).toInt()
    val lastLap = laps > 0 && lap == laps
    return if (into < workMs) PhaseInfo(Phase.WORK, lap, workMs - into, lastLap)
    else PhaseInfo(Phase.BREAK, lap, lapMs - into, lastLap)
  }

  fun checkpoint(nowElapsed: Long) = Persisted(
    setId, setName, workMs, breakMs, laps, blockMessages,
    activeElapsedMs = activeElapsed(nowElapsed),
    capturedAtElapsed = nowElapsed,
    paused = paused,
  )

  companion object {
    /**
     * Same boot: the time since the checkpoint counts. After a reboot elapsedRealtime restarted, so resume from the
     * checkpoint with a new base: at most the last checkpoint interval is repeated, Work is never shortened.
     */
    fun restore(p: Persisted, nowElapsed: Long, bootChanged: Boolean): SessionClock {
      val clock = SessionClock(p.setId, p.setName, p.workMs, p.breakMs, p.laps, p.blockMessages)
      clock.banked = p.activeElapsedMs
      clock.runningSince = when {
        p.paused -> null
        bootChanged -> nowElapsed
        else -> p.capturedAtElapsed
      }
      return clock
    }
  }
}
