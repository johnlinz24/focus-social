package expo.modules.focusblocker

import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test

class MatcherTest {
  private val policy = TestPolicy.policy

  private fun node(viewId: String? = null, desc: String? = null, text: String? = null, selected: Boolean = false, visible: Boolean = true) =
    NodeInfo(viewId, desc, text, selected, visible)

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
    val matched = Matcher.match(policy, "com.linkedin.android", listOf(node(desc = "messaging")))
    assertEquals(setOf("linkedin.messaging"), matched)
  }

  /** Instagram's tab bar as captured on the Xiaomi 14T (Instagram, Dec 2026): every tab button is always on screen. */
  private fun instagramTabBar(selected: String): List<NodeInfo> {
    val ig = "com.instagram.android:id/"
    return listOf(
      node(viewId = "${ig}tab_bar"),
      node(viewId = "${ig}feed_tab", desc = "Home", selected = selected == "Home"),
      node(viewId = "${ig}clips_tab", desc = "Reels", selected = selected == "Reels"),
      node(viewId = "${ig}direct_tab", desc = "Message", selected = selected == "Message"),
      node(viewId = "${ig}search_tab", desc = "Search and explore", selected = selected == "Search and explore"),
      node(viewId = "${ig}profile_tab", desc = "Profile", selected = selected == "Profile"),
    )
  }

  @Test fun instagramMessagesTabIsNotTheHomeFeed() {
    assertEquals(setOf("instagram.messages"), Matcher.match(policy, "com.instagram.android", instagramTabBar("Message")))
  }

  @Test fun offScreenPagesDoNotMatch() {
    // Instagram keeps the Reels page loaded next to Messages; it is in the tree but not visible.
    val nodes = instagramTabBar("Message") + node(viewId = "com.instagram.android:id/clips_viewer_view_pager", visible = false)
    assertEquals(setOf("instagram.messages"), Matcher.match(policy, "com.instagram.android", nodes))
  }

  @Test fun instagramEachTabMatchesOnlyItsOwnSection() {
    val pkg = "com.instagram.android"
    assertEquals(setOf("instagram.feed"), Matcher.match(policy, pkg, instagramTabBar("Home")))
    assertEquals(setOf("instagram.reels"), Matcher.match(policy, pkg, instagramTabBar("Reels")))
    assertEquals(setOf("instagram.explore"), Matcher.match(policy, pkg, instagramTabBar("Search and explore")))
    assertTrue(Matcher.match(policy, pkg, instagramTabBar("Profile")).isEmpty())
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
