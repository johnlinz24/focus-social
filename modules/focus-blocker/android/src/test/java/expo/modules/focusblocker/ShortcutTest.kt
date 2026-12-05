package expo.modules.focusblocker

import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test

class ShortcutTest {
  private val policy = TestPolicy.policy
  private fun cover(sectionId: String, fullScreen: Boolean = false) = BlockDecision.Cover(sectionId, fullScreen, note = null, allowBypass = true)

  @Test fun homeFeedCoverOffersInstagramMessages() {
    assertEquals(listOf("Message"), Shortcut.messagesTabLabels(policy, cover("instagram.feed"), inSession = false))
  }

  @Test fun noShortcutWhenMessagesAreBlockedToo() {
    val blocked = policy.copy(normalBlocks = policy.normalBlocks + NormalBlock("instagram.messages", null))
    assertTrue(Shortcut.messagesTabLabels(blocked, cover("instagram.feed"), inSession = false).isEmpty())
  }

  @Test fun aSessionThatLeavesMessagesOpenOffersThemEvenIfNormallyBlocked() {
    val blocked = policy.copy(normalBlocks = policy.normalBlocks + NormalBlock("instagram.messages", null))
    assertEquals(listOf("Message"), Shortcut.messagesTabLabels(blocked, cover("instagram.app"), inSession = true))
  }

  @Test fun noShortcutOnFullScreenCovers() {
    assertTrue(Shortcut.messagesTabLabels(policy, cover("instagram.app", fullScreen = true), inSession = false).isEmpty())
  }

  @Test fun noShortcutForAnAppWithoutMessages() {
    assertTrue(Shortcut.messagesTabLabels(policy, cover("facebook.reels"), inSession = false).isEmpty())
  }
}
