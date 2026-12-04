package expo.modules.focusblocker

sealed class BlockDecision {
  object Hide : BlockDecision()

  data class Cover(
    val sectionId: String,
    /** False leaves the app's tab bar usable. */
    val fullScreen: Boolean,
    val note: String?,
    /** Whether "Let me in for 5 min" is offered (never during a focus session). */
    val allowBypass: Boolean,
  ) : BlockDecision()
}

/** The session as blocking sees it. A paused session reports the phase it was paused in. */
data class ActiveSession(val phase: Phase, val blockMessages: Boolean)

object Decision {
  /**
   * @param allowances section id -> elapsedRealtime until which "Let me in" allows it.
   */
  fun decide(
    policy: Policy,
    packageName: String,
    matched: Set<String>,
    session: ActiveSession?,
    allowances: Map<String, Long>,
    nowElapsed: Long,
  ): BlockDecision {
    val app = policy.appForPackage(packageName) ?: return BlockDecision.Hide
    val wholeAppId = "${app.appId}.app"
    val live = session?.takeIf { it.phase != Phase.DONE }

    if (live != null) {
      if (live.phase == Phase.BREAK) return BlockDecision.Hide
      if (live.blockMessages) return BlockDecision.Cover(wholeAppId, fullScreen = true, note = null, allowBypass = false)
      if (policy.section(wholeAppId)?.isMessages == true) return BlockDecision.Hide
      if (matched.any { policy.section(it)?.isMessages == true }) return BlockDecision.Hide
      return BlockDecision.Cover(wholeAppId, fullScreen = false, note = null, allowBypass = false)
    }

    fun allowed(id: String) = (allowances[id] ?: Long.MIN_VALUE) > nowElapsed

    policy.normalBlock(wholeAppId)?.let { block ->
      if (!allowed(wholeAppId)) return BlockDecision.Cover(wholeAppId, fullScreen = true, note = block.note, allowBypass = true)
    }
    for (id in matched) {
      val block = policy.normalBlock(id) ?: continue
      if (!allowed(id)) return BlockDecision.Cover(id, fullScreen = false, note = block.note, allowBypass = true)
    }
    return BlockDecision.Hide
  }
}
