package expo.modules.focusblocker

/** Where the block screen goes, in screen pixels: from [top], [height] tall (null: to the bottom of the screen). */
data class CoverArea(val top: Int, val height: Int?) {
  companion object {
    val FULL = CoverArea(0, null)

    /**
     * Leaves the app's tab bar uncovered so the user can switch tabs. A tab bar found by id is at the bottom; without
     * one, the selected tab says where the bar is: in the top half, cover below it (Facebook); otherwise above it.
     */
    fun of(fullScreen: Boolean, tabBarTop: Int?, selectedTab: NodeInfo?, screenHeight: Int): CoverArea {
      if (fullScreen) return FULL
      if (tabBarTop != null) return CoverArea(0, tabBarTop)
      val tab = selectedTab ?: return FULL
      return if (tab.top < screenHeight / 2) CoverArea(tab.bottom, screenHeight - tab.bottom) else CoverArea(0, tab.top)
    }
  }
}
