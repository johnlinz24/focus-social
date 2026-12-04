package expo.modules.focusblocker

import android.content.ComponentName
import android.content.Context
import android.provider.Settings

/** True when our accessibility service is switched on in Settings. */
fun isAccessibilityEnabled(context: Context): Boolean {
  val ours = ComponentName(context, BlockerAccessibilityService::class.java)
  val enabled = Settings.Secure.getString(context.contentResolver, Settings.Secure.ENABLED_ACCESSIBILITY_SERVICES) ?: return false
  return enabled.split(':').any { ComponentName.unflattenFromString(it) == ours }
}
