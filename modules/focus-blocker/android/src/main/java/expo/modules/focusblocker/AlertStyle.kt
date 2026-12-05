package expo.modules.focusblocker

/** What plays when a phase ends: the user's "Timer alert" setting. */
enum class AlertSound(val id: String) {
  /** The phone's notification sound; follows silent and vibrate mode. */
  NOTIFICATION("notification"),
  /** The phone's alarm sound on the alarm volume; plays on silent. */
  ALARM("alarm"),
  NONE("none");

  companion object {
    fun from(id: String?) = entries.firstOrNull { it.id == id }
  }
}

enum class AlertVibration(val id: String, val pattern: LongArray?) {
  SHORT("short", longArrayOf(0, 250, 150, 250)),
  LONG("long", longArrayOf(0, 600, 200, 600, 200, 600)),
  OFF("off", null);

  companion object {
    fun from(id: String?) = entries.firstOrNull { it.id == id }
  }
}

data class AlertStyle(val sound: AlertSound, val vibration: AlertVibration) {
  companion object {
    val DEFAULT = AlertStyle(AlertSound.NOTIFICATION, AlertVibration.LONG)

    fun of(sound: String?, vibration: String?) = AlertStyle(
      AlertSound.from(sound) ?: DEFAULT.sound,
      AlertVibration.from(vibration) ?: DEFAULT.vibration,
    )
  }
}
