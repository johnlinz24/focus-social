package expo.modules.focusblocker

import android.content.Context
import android.content.SharedPreferences
import android.provider.Settings
import org.json.JSONArray
import org.json.JSONObject
import java.util.UUID

/** Everything the native side keeps, in SharedPreferences `focus_blocker`. Safe to call from any thread. */
class BlockerStore(context: Context) {
  private val app = context.applicationContext
  private val prefs: SharedPreferences = app.getSharedPreferences("focus_blocker", Context.MODE_PRIVATE)

  @Volatile private var cachedPolicy: Pair<String, Policy>? = null

  var policyJson: String?
    get() = prefs.getString(KEY_POLICY, null)
    set(value) {
      prefs.edit().putString(KEY_POLICY, value).apply()
    }

  /** The "Timer alert" setting: what plays when a phase ends. */
  var alertStyle: AlertStyle
    get() = AlertStyle.of(prefs.getString(KEY_ALERT_SOUND, null), prefs.getString(KEY_ALERT_VIBRATION, null))
    set(value) {
      prefs.edit().putString(KEY_ALERT_SOUND, value.sound.id).putString(KEY_ALERT_VIBRATION, value.vibration.id).apply()
    }

  /** Parsed policy, or an empty one when none was sent yet or it doesn't parse. */
  val policy: Policy
    get() {
      val json = policyJson ?: return Policy.EMPTY
      cachedPolicy?.let { (j, p) -> if (j == json) return p }
      val parsed = runCatching { Policy.parse(json) }.getOrDefault(Policy.EMPTY)
      cachedPolicy = json to parsed
      return parsed
    }

  @get:Synchronized @set:Synchronized
  var session: Persisted?
    get() = prefs.getString(KEY_SESSION, null)?.let { runCatching { sessionFromJson(JSONObject(it)) }.getOrNull() }
    set(value) {
      prefs.edit().apply {
        if (value == null) remove(KEY_SESSION).remove(KEY_SESSION_BOOT)
        else putString(KEY_SESSION, sessionToJson(value).toString()).putInt(KEY_SESSION_BOOT, bootCount())
      }.apply()
    }

  /** True when the phone restarted since the session was last saved (elapsedRealtime restarted from zero). */
  fun sessionBootChanged(): Boolean = prefs.getInt(KEY_SESSION_BOOT, -1) != bootCount()

  /**
   * The running session's clock, if any. The first read after a reboot re-bases the clock and saves it, so the time
   * since the last checkpoint before the reboot is repeated rather than lost (Work is never shortened).
   */
  @Synchronized
  fun sessionClock(nowElapsed: Long): SessionClock? {
    val saved = session ?: return null
    val bootChanged = sessionBootChanged()
    val clock = SessionClock.restore(saved, nowElapsed, bootChanged)
    if (bootChanged) session = clock.checkpoint(nowElapsed)
    return clock
  }

  /** section id -> elapsedRealtime the "Let me in" allowance lasts until. Cleared on reboot. */
  @get:Synchronized
  val allowances: Map<String, Long>
    get() {
      if (prefs.getInt(KEY_ALLOW_BOOT, -1) != bootCount()) return emptyMap()
      val json = JSONObject(prefs.getString(KEY_ALLOW, "{}") ?: "{}")
      return json.keys().asSequence().associateWith { json.getLong(it) }
    }

  @Synchronized
  fun allow(sectionId: String, untilElapsed: Long, nowElapsed: Long) {
    val next = allowances.filterValues { it > nowElapsed } + (sectionId to untilElapsed)
    prefs.edit()
      .putString(KEY_ALLOW, JSONObject(next as Map<*, *>).toString())
      .putInt(KEY_ALLOW_BOOT, bootCount())
      .apply()
  }

  @Synchronized
  fun appendEvent(type: String, sectionId: String? = null, note: String? = null, setName: String? = null, lap: Int? = null) {
    val events = JSONArray(prefs.getString(KEY_EVENTS, "[]"))
    events.put(
      JSONObject()
        .put("id", UUID.randomUUID().toString())
        .put("type", type)
        .put("sectionId", sectionId ?: JSONObject.NULL)
        .put("note", note ?: JSONObject.NULL)
        .put("setName", setName ?: JSONObject.NULL)
        .put("lap", lap ?: JSONObject.NULL)
        .put("at", System.currentTimeMillis()),
    )
    prefs.edit().putString(KEY_EVENTS, events.toString()).commit()
  }

  /** Returns the logged events and clears the log. JS dedupes on `id`, so a crash between the two is harmless. */
  @Synchronized
  fun drainEvents(): List<JSONObject> {
    val events = JSONArray(prefs.getString(KEY_EVENTS, "[]")).objects()
    prefs.edit().putString(KEY_EVENTS, "[]").commit()
    return events
  }

  private fun bootCount(): Int = Settings.Global.getInt(app.contentResolver, Settings.Global.BOOT_COUNT, 0)

  companion object {
    private const val KEY_POLICY = "policy"
    private const val KEY_ALERT_SOUND = "alert_sound"
    private const val KEY_ALERT_VIBRATION = "alert_vibration"
    private const val KEY_SESSION = "session"
    private const val KEY_SESSION_BOOT = "session_boot"
    private const val KEY_ALLOW = "allowances"
    private const val KEY_ALLOW_BOOT = "allowances_boot"
    private const val KEY_EVENTS = "events"

    fun sessionToJson(p: Persisted): JSONObject = JSONObject()
      .put("setId", p.setId).put("setName", p.setName)
      .put("workMs", p.workMs).put("breakMs", p.breakMs).put("laps", p.laps)
      .put("blockMessages", p.blockMessages).put("activeElapsedMs", p.activeElapsedMs)
      .put("capturedAtElapsed", p.capturedAtElapsed).put("paused", p.paused)

    fun sessionFromJson(o: JSONObject) = Persisted(
      setId = o.getString("setId"), setName = o.getString("setName"),
      workMs = o.getLong("workMs"), breakMs = o.getLong("breakMs"), laps = o.getInt("laps"),
      blockMessages = o.getBoolean("blockMessages"), activeElapsedMs = o.getLong("activeElapsedMs"),
      capturedAtElapsed = o.getLong("capturedAtElapsed"), paused = o.getBoolean("paused"),
    )
  }
}
