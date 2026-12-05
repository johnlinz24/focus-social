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
    val matched = Matcher.match(policy, "com.facebook.katana", listOf(node(desc = "story viewer")))
    assertEquals(setOf("facebook.stories"), matched)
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

  /** Facebook's tab bar as captured on the Xiaomi 14T (Dec 2026): at the top, ids hidden, "Name, tab N of 6" labels. */
  private fun facebookTabBar(selected: String): List<NodeInfo> =
    listOf("Home", "Reels", "Friends", "Marketplace", "Notifications", "Profile").mapIndexed { i, name ->
      NodeInfo("com.facebook.katana:id/(name removed)", "$name, tab ${i + 1} of 6", null, name == selected, top = 138, bottom = 281)
    }

  @Test fun facebookTabLabelsMatchWithTheirPosition() {
    val pkg = "com.facebook.katana"
    assertEquals(setOf("facebook.reels"), Matcher.match(policy, pkg, facebookTabBar("Reels")))
    assertEquals(setOf("facebook.feed"), Matcher.match(policy, pkg, facebookTabBar("Home")))
    assertEquals(setOf("facebook.marketplace"), Matcher.match(policy, pkg, facebookTabBar("Marketplace")))
    assertTrue(Matcher.match(policy, pkg, facebookTabBar("Friends")).isEmpty())
  }

  @Test fun aLabelOnlyMatchesTheWholeName() {
    // "Home" must not match a tab called "Home and away, tab 1 of 2".
    val nodes = listOf(node(desc = "Home and away, tab 1 of 2", selected = true))
    assertTrue(Matcher.match(policy, "com.facebook.katana", nodes).isEmpty())
  }

  /** TikTok as captured on the Xiaomi 14T (Dec 2026): ids obfuscated, two tab rows. */
  private fun tiktok(top: String, bottom: String): List<NodeInfo> =
    listOf("Friends", "Following", "For You").map { NodeInfo("android:id/text1", null, it, it == top) } +
      listOf("Home", "Shop", "Inbox", "Profile").map { NodeInfo(null, it, null, it == bottom) }

  @Test fun tiktokMatchesTheSelectedTopTabAndInbox() {
    val pkg = "com.ss.android.ugc.trill"
    assertEquals(setOf("tiktok.foryou"), Matcher.match(policy, pkg, tiktok("For You", "Home")))
    assertEquals(setOf("tiktok.following"), Matcher.match(policy, pkg, tiktok("Following", "Home")))
    assertEquals(setOf("tiktok.friends"), Matcher.match(policy, pkg, tiktok("Friends", "Home")))
    assertEquals(setOf("tiktok.inbox"), Matcher.match(policy, pkg, listOf("Home", "Shop", "Inbox", "Profile").map { NodeInfo(null, it, null, it == "Inbox") }))
  }

  /**
   * X as captured on the Xiaomi 14T (Dec 2026): the selected flag sits on an unlabelled box, the tab's name on a
   * child inside it ("For you" at the top, "Home" in the bottom bar).
   */
  private fun xTabs(top: String?, bottom: String): List<NodeInfo> =
    listOf("For you", "Following").map { NodeInfo(null, null, null, it == top, childLabels = listOf(it, it)) } +
      listOf("Home", "Explore", "Grok", "Notifications tab", "Messages").map { NodeInfo(null, null, null, it == bottom, childLabels = listOf(it)) }

  @Test fun xTabsMatchByTheNameInsideTheSelectedBox() {
    val pkg = "com.twitter.android"
    assertEquals(setOf("x.foryou"), Matcher.match(policy, pkg, xTabs("For you", "Home")))
    assertEquals(setOf("x.following"), Matcher.match(policy, pkg, xTabs("Following", "Home")))
    assertEquals(setOf("x.explore"), Matcher.match(policy, pkg, xTabs(null, "Explore")))
    assertEquals(setOf("x.messages"), Matcher.match(policy, pkg, xTabs(null, "Messages")))
  }

  @Test fun linkedinHomeIsNotMessagingEvenWithTheMessagingButton() {
    // Captured: the Home screen has the Messaging button; the inbox has conversation_list_container.
    val li = "com.linkedin.android:id/"
    val home = listOf(
      node(viewId = "${li}home_messaging", desc = "messaging"),
      node(viewId = "${li}tab_feed", desc = "Home 1 of 5", selected = true),
      node(viewId = "${li}slim_notification_badge_label", text = "Home", selected = true),
    )
    assertEquals(setOf("linkedin.feed"), Matcher.match(policy, "com.linkedin.android", home))
    val inbox = listOf(node(viewId = "${li}conversation_list_container"), node(desc = "Search messages"))
    assertEquals(setOf("linkedin.messaging"), Matcher.match(policy, "com.linkedin.android", inbox))
  }
}
