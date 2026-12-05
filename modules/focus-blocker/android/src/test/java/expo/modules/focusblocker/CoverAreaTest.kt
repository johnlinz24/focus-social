package expo.modules.focusblocker

import org.junit.Assert.assertEquals
import org.junit.Test

class CoverAreaTest {
  private val screen = 2712
  private fun tab(top: Int, bottom: Int) = NodeInfo(null, "Reels", null, true, top = top, bottom = bottom)

  @Test fun fullScreenCoversEverything() {
    assertEquals(CoverArea(0, null), CoverArea.of(fullScreen = true, tabBarTop = 2452, selectedTab = null, screenHeight = screen))
  }

  @Test fun bottomTabBarFoundByIdLeavesItUncovered() {
    assertEquals(CoverArea(0, 2452), CoverArea.of(false, tabBarTop = 2452, selectedTab = tab(2491, 2647), screenHeight = screen))
  }

  @Test fun topTabBarIsLeftUncoveredAndTheRestBelowItIsCovered() {
    // Facebook: tabs at the top, no tab bar id.
    assertEquals(CoverArea(281, screen - 281), CoverArea.of(false, tabBarTop = null, selectedTab = tab(138, 281), screenHeight = screen))
  }

  @Test fun bottomSelectedTabWithoutTabBarId() {
    assertEquals(CoverArea(0, 2491), CoverArea.of(false, tabBarTop = null, selectedTab = tab(2491, 2647), screenHeight = screen))
  }

  @Test fun noTabBarAtAllCoversEverything() {
    assertEquals(CoverArea(0, null), CoverArea.of(false, tabBarTop = null, selectedTab = null, screenHeight = screen))
  }
}
