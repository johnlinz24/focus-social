package expo.modules.focusblocker

import java.text.DateFormat
import java.util.Date

object SessionText {
  /** Wall-clock time in the phone's format, e.g. 17:08. */
  fun clockTime(epochMs: Long): String = DateFormat.getTimeInstance(DateFormat.SHORT).format(Date(epochMs))

  /** 50:00, or 1:05:00 past an hour. */
  fun timeLeft(ms: Long): String {
    val total = (ms + 999) / 1000
    val h = total / 3600
    val m = (total % 3600) / 60
    val s = total % 60
    return if (h > 0) "%d:%02d:%02d".format(h, m, s) else "%d:%02d".format(m, s)
  }

  /** "Study: work, lap 2 of 3", "Study: break", "Project work: work, lap 4". */
  fun title(setName: String, info: PhaseInfo, laps: Int): String = when (info.phase) {
    Phase.BREAK -> "$setName: break"
    Phase.DONE -> "Finished $setName"
    Phase.WORK -> if (laps > 0) "$setName: work, lap ${info.lap} of $laps" else "$setName: work, lap ${info.lap}"
  }
}
