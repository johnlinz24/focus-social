package expo.modules.focusblocker

import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test

class MatcherTest {
  private val policy = TestPolicy.policy

  private fun node(viewId: String? = null, desc: String? = null, text: String? = null, selected: Boolean = false) =
    NodeInfo(viewId, desc, text, selected)

  @Test fun parsesTheJsPolicy() {
    assertEquals(6, policy.apps.size)
    assertEquals(listOf("com.zhiliaoapp.musically", "com.ss.android.ugc.trill"), policy.appForPackage("com.ss.android.ugc.trill")?.packages)
    assertEquals("I lose an hour every night.", policy.normalBlock("instagram.reels")?.note)
    assertEquals(null, policy.normalBlock("tiktok.app")?.note)
    assertEquals(null, policy.section("instagram.app")?.matcher)
  }

  @Test fun matchesOnViewId() {
    val matched = Matcher.match(policy, "com.instagram.android", listOf(node(viewId = "com.instagram.android:id/clips_viewer_view_pager")))
    assertEquals(setOf("instagram.reels"), matched)
  }

  @Test fun matchesOnContentDescriptionIgnoringCase() {
    val matched = Matcher.match(policy, "com.instagram.android", listOf(node(desc = "messenger")))
    assertEquals(setOf("instagram.messages"), matched)
  }

  @Test fun matchesSelectedTabLabelsOnly() {
    val unselected = Matcher.match(policy, "com.twitter.android", listOf(node(text = "For you", selected = false)))
    assertTrue(unselected.isEmpty())
    val selected = Matcher.match(policy, "com.twitter.android", listOf(node(desc = "For you", selected = true)))
    assertEquals(setOf("x.foryou"), selected)
  }

  @Test fun unknownPackageMatchesNothing() {
    assertTrue(Matcher.match(policy, "com.android.chrome", listOf(node(text = "Reels", selected = true))).isEmpty())
  }
}
