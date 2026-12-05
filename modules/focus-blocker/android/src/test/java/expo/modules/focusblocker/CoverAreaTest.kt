package expo.modules.focusblocker

import org.junit.Assert.assertEquals
import org.junit.Test

class CoverAreaTest {
  private val screen = 2712
  private fun sel(top: Int, bottom: Int) = NodeInfo(null, "tab", null, true, top = top, bottom = bottom)

  @Test fun fullScreenCoversEverything() {
    assertEquals(CoverArea(0, null), CoverArea.of(fullScreen = true, tabBarTop = 2452, selected = listOf(sel(138, 281)), screenHeight = screen))
  }

  @Test fun instagramBottomTabBarFoundById() {
    assertEquals(CoverArea(0, 2452), CoverArea.of(false, tabBarTop = 2452, selected = listOf(sel(2491, 2647)), screenHeight = screen))
  }

  @Test fun facebookTopTabBarIsLeftUncovered() {
    assertEquals(CoverArea(281, screen - 281), CoverArea.of(false, tabBarTop = null, selected = listOf(sel(138, 281)), screenHeight = screen))
  }

  @Test fun bottomSelectedTabWithoutTabBarId() {
    assertEquals(CoverArea(0, 2491), CoverArea.of(false, tabBarTop = null, selected = listOf(sel(2491, 2647)), screenHeight = screen))
  }

  @Test fun tiktokCoversBetweenItsTopAndBottomTabs() {
    // Captured: "For You" selected at the top (138..327), "Home" selected in the bottom bar (2501..2660), plus the
    // label inside the Home tab (2600..2642).
    val selected = listOf(sel(829, 1038).copy(top = 138, bottom = 327), sel(2501, 2660), sel(2600, 2642))
    assertEquals(CoverArea(327, 2501 - 327), CoverArea.of(false, tabBarTop = null, selected = selected, screenHeight = screen))
  }

  @Test fun tallSelectedViewsAreNotTabs() {
    // A selected item filling half the screen is content, not a tab bar.
    assertEquals(CoverArea(0, null), CoverArea.of(false, tabBarTop = null, selected = listOf(sel(300, 1700)), screenHeight = screen))
  }

  @Test fun noTabBarAtAllCoversEverything() {
    assertEquals(CoverArea(0, null), CoverArea.of(false, tabBarTop = null, selected = emptyList(), screenHeight = screen))
  }
}
