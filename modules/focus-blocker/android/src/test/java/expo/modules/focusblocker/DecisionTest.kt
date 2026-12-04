package expo.modules.focusblocker

import org.junit.Assert.assertEquals
import org.junit.Test

class DecisionTest {
  private val policy = TestPolicy.policy
  private val ig = "com.instagram.android"
  private val now = 1_000_000L

  private fun decide(
    pkg: String,
    matched: Set<String> = emptySet(),
    session: ActiveSession? = null,
    allowances: Map<String, Long> = emptyMap(),
    p: Policy = policy,
  ) = Decision.decide(p, pkg, matched, session, allowances, now)

  @Test fun packageNotInPolicyHides() {
    assertEquals(BlockDecision.Hide, decide("com.android.chrome", session = ActiveSession(Phase.WORK, true)))
  }

  @Test fun breakHidesEvenNormalBlocks() {
    assertEquals(BlockDecision.Hide, decide(ig, setOf("instagram.reels"), ActiveSession(Phase.BREAK, true)))
  }

  @Test fun doneSessionFallsBackToNormalRules() {
    assertEquals(
      BlockDecision.Cover("instagram.reels", false, "I lose an hour every night.", true),
      decide(ig, setOf("instagram.reels"), ActiveSession(Phase.DONE, true)),
    )
  }

  @Test fun workWithMessagesBlockedCoversTheWholeAppFullScreen() {
    val expected = BlockDecision.Cover("instagram.app", true, null, false)
    assertEquals(expected, decide(ig, setOf("instagram.messages"), ActiveSession(Phase.WORK, true)))
    assertEquals(
      BlockDecision.Cover("messenger.app", true, null, false),
      decide("com.facebook.orca", session = ActiveSession(Phase.WORK, true)),
    )
  }

  @Test fun workWithMessagesOpenLeavesMessengerAndInboxesFree() {
    val work = ActiveSession(Phase.WORK, false)
    assertEquals(BlockDecision.Hide, decide("com.facebook.orca", session = work))
    assertEquals(BlockDecision.Hide, decide(ig, setOf("instagram.messages"), work))
    assertEquals(BlockDecision.Cover("instagram.app", false, null, false), decide(ig, setOf("instagram.feed"), work))
    assertEquals(BlockDecision.Cover("instagram.app", false, null, false), decide(ig, emptySet(), work))
  }

  @Test fun normalWholeAppBlockCoversFullScreenWithBypass() {
    assertEquals(BlockDecision.Cover("tiktok.app", true, null, true), decide("com.ss.android.ugc.trill"))
  }

  @Test fun normalSectionBlockCoversWithItsNote() {
    assertEquals(
      BlockDecision.Cover("instagram.reels", false, "I lose an hour every night.", true),
      decide(ig, setOf("instagram.feed", "instagram.reels")),
    )
  }

  @Test fun noBlockedMatchHides() {
    assertEquals(BlockDecision.Hide, decide(ig, setOf("instagram.messages")))
    assertEquals(BlockDecision.Hide, decide("com.twitter.android", setOf("x.foryou")))
    assertEquals(BlockDecision.Hide, decide(ig, setOf("instagram.reels"), p = TestPolicy.unblocked))
  }

  @Test fun liveAllowanceLetsInAndExpiryCoversAgain() {
    val reels = setOf("instagram.reels")
    assertEquals(BlockDecision.Hide, decide(ig, reels, allowances = mapOf("instagram.reels" to now + 1)))
    assertEquals(
      BlockDecision.Cover("instagram.reels", false, "I lose an hour every night.", true),
      decide(ig, reels, allowances = mapOf("instagram.reels" to now)),
    )
    assertEquals(BlockDecision.Hide, decide("com.zhiliaoapp.musically", allowances = mapOf("tiktok.app" to now + 300_000)))
  }

  @Test fun allowancesDoNotApplyDuringWork() {
    assertEquals(
      BlockDecision.Cover("tiktok.app", true, null, false),
      decide("com.zhiliaoapp.musically", session = ActiveSession(Phase.WORK, true), allowances = mapOf("tiktok.app" to now + 1)),
    )
  }
}
