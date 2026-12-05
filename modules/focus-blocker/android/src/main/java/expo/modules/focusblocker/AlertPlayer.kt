package expo.modules.focusblocker

import android.content.Context
import android.media.AudioAttributes
import android.media.AudioManager
import android.media.Ringtone
import android.media.RingtoneManager
import android.os.Build
import android.os.Handler
import android.os.Looper
import android.os.VibrationAttributes
import android.os.VibrationEffect
import android.os.VibratorManager

/**
 * Plays the "Timer alert": the chosen sound and vibration. The phase notifications themselves are silent, so this is
 * the only thing that makes a sound, and the setting applies at once (a notification channel's sound can't change).
 */
object AlertPlayer {
  private const val ALARM_MS = 5_000L
  private val handler = Handler(Looper.getMainLooper())
  private var playing: Ringtone? = null
  private val stop = Runnable { playing?.stop(); playing = null }

  fun play(context: Context, style: AlertStyle) {
    val audio = context.getSystemService(AudioManager::class.java)
    val ringer = audio?.ringerMode ?: AudioManager.RINGER_MODE_NORMAL
    vibrate(context, style, ringer)
    sound(context, style.sound, ringer)
  }

  private fun vibrate(context: Context, style: AlertStyle, ringer: Int) {
    val pattern = style.vibration.pattern ?: return
    // Silent mode means still, unless the user picked the alarm, which goes off anyway.
    if (ringer == AudioManager.RINGER_MODE_SILENT && style.sound != AlertSound.ALARM) return
    val vm = context.getSystemService(VibratorManager::class.java) ?: return
    val effect = VibrationEffect.createWaveform(pattern, -1)
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
      vm.defaultVibrator.vibrate(effect, VibrationAttributes.createForUsage(VibrationAttributes.USAGE_ALARM))
    } else {
      vm.defaultVibrator.vibrate(effect)
    }
  }

  private fun sound(context: Context, sound: AlertSound, ringer: Int) {
    val (type, usage) = when (sound) {
      AlertSound.NONE -> return
      AlertSound.NOTIFICATION -> {
        if (ringer != AudioManager.RINGER_MODE_NORMAL) return
        RingtoneManager.TYPE_NOTIFICATION to AudioAttributes.USAGE_NOTIFICATION
      }
      AlertSound.ALARM -> RingtoneManager.TYPE_ALARM to AudioAttributes.USAGE_ALARM
    }
    val uri = RingtoneManager.getActualDefaultRingtoneUri(context, type)
      ?: RingtoneManager.getDefaultUri(type)
      ?: RingtoneManager.getDefaultUri(RingtoneManager.TYPE_NOTIFICATION)
      ?: return
    val ringtone = RingtoneManager.getRingtone(context, uri) ?: return
    handler.removeCallbacks(stop)
    playing?.stop()
    ringtone.audioAttributes = AudioAttributes.Builder()
      .setUsage(usage)
      .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION)
      .build()
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) ringtone.isLooping = sound == AlertSound.ALARM
    runCatching { ringtone.play() }
    playing = ringtone
    handler.postDelayed(stop, ALARM_MS)
  }
}
