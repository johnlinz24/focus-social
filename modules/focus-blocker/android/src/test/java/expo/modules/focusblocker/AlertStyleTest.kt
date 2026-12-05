package expo.modules.focusblocker

import org.junit.Assert.assertArrayEquals
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Test

class AlertStyleTest {
  @Test fun defaultsAreNotificationSoundAndLongVibration() {
    val style = AlertStyle.of(null, null)
    assertEquals(AlertSound.NOTIFICATION, style.sound)
    assertEquals(AlertVibration.LONG, style.vibration)
  }

  @Test fun readsStoredNamesAndFallsBackOnUnknownOnes() {
    assertEquals(AlertStyle(AlertSound.ALARM, AlertVibration.OFF), AlertStyle.of("alarm", "off"))
    assertEquals(AlertStyle(AlertSound.NONE, AlertVibration.SHORT), AlertStyle.of("none", "short"))
    assertEquals(AlertStyle(AlertSound.NOTIFICATION, AlertVibration.LONG), AlertStyle.of("loud", "forever"))
  }

  @Test fun vibrationPatterns() {
    assertArrayEquals(longArrayOf(0, 250, 150, 250), AlertVibration.SHORT.pattern)
    assertArrayEquals(longArrayOf(0, 600, 200, 600, 200, 600), AlertVibration.LONG.pattern)
    assertNull(AlertVibration.OFF.pattern)
  }

  @Test fun namesRoundTrip() {
    AlertSound.entries.forEach { assertEquals(it, AlertSound.from(it.id)) }
    AlertVibration.entries.forEach { assertEquals(it, AlertVibration.from(it.id)) }
  }
}
