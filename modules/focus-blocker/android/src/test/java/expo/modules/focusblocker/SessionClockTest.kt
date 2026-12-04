package expo.modules.focusblocker

import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test

class SessionClockTest {
  private val work = 3_600_000L
  private val brk = 300_000L

  private fun clock(laps: Int = 0, startAt: Long = 0L) =
    SessionClock("study", "Study", work, brk, laps, blockMessages = true).also { it.start(startAt) }

  @Test fun repeatsLapsUntilStopped() {
    val c = clock()
    assertEquals(PhaseInfo(Phase.WORK, 1, work, false), c.phaseAt(0))
    assertEquals(PhaseInfo(Phase.BREAK, 1, brk, false), c.phaseAt(work))
    assertEquals(PhaseInfo(Phase.WORK, 2, work, false), c.phaseAt(work + brk))
  }

  @Test fun finishesAfterLastWorkPhase() {
    val c = clock(laps = 2)
    assertEquals(PhaseInfo(Phase.WORK, 2, work, true), c.phaseAt(work + brk))
    assertEquals(Phase.DONE, c.phaseAt(2 * work + brk).phase)
    assertEquals(Phase.DONE, clock(laps = 1).phaseAt(work).phase)
  }

  @Test fun pauseStopsTheClock() {
    val c = clock()
    c.pause(600_000)
    assertEquals(3_000_000L, c.phaseAt(5_000_000).remainingMs)
    c.resume(5_000_000)
    assertEquals(2_900_000L, c.phaseAt(5_100_000).remainingMs)
  }

  @Test fun sameBootRestoreCountsTimeSinceCheckpoint() {
    val c = clock(startAt = 10_000)
    val saved = c.checkpoint(10_000 + 600_000)
    val restored = SessionClock.restore(saved, nowElapsed = 10_000 + 700_000, bootChanged = false)
    assertEquals(c.phaseAt(10_000 + 700_000), restored.phaseAt(10_000 + 700_000))
  }

  @Test fun rebootNeverShortensWork() {
    val c = clock(startAt = 50_000_000)
    val saved = c.checkpoint(50_000_000 + 600_000)
    val remainingAtCheckpoint = c.phaseAt(50_000_000 + 600_000).remainingMs
    // After a reboot elapsedRealtime starts small again.
    val restored = SessionClock.restore(saved, nowElapsed = 20_000, bootChanged = true)
    val info = restored.phaseAt(20_000)
    assertEquals(Phase.WORK, info.phase)
    assertTrue(info.remainingMs >= remainingAtCheckpoint)
    assertEquals(remainingAtCheckpoint - 1_000, restored.phaseAt(21_000).remainingMs)
  }

  @Test fun pausedSessionStaysPausedAcrossReboot() {
    val c = clock()
    c.pause(600_000)
    val restored = SessionClock.restore(c.checkpoint(700_000), nowElapsed = 5, bootChanged = true)
    assertTrue(restored.paused)
    assertEquals(3_000_000L, restored.phaseAt(9_999_999).remainingMs)
  }
}
