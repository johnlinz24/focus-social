package expo.modules.focusblocker

/** Where the block screen goes, in screen pixels: from [top], [height] tall (null: to the bottom of the screen). */
data class CoverArea(val top: Int, val height: Int?) {
  companion object {
    val FULL = CoverArea(0, null)

    /**
     * Leaves the app's tab rows uncovered so the user can switch tabs. Selected tabs say where the rows are: one in
     * the top half is a top row (Facebook, TikTok's For You / Following), one in the bottom half a bottom row
     * (TikTok's Home / Inbox). A tab bar found by id is a bottom row. Selected views taller than [MAX_TAB_SHARE] of
     * the screen are content, not tabs. The cover fills the space between the rows.
     */
    fun of(fullScreen: Boolean, tabBarTop: Int?, selected: List<NodeInfo>, screenHeight: Int): CoverArea {
      if (fullScreen) return FULL
      val tabs = selected.filter { it.bottom > it.top && it.bottom - it.top <= screenHeight * MAX_TAB_SHARE }
      val middle = screenHeight / 2
      val top = tabs.filter { it.top < middle }.maxOfOrNull { it.bottom } ?: 0
      val bottom = (tabs.filter { it.top >= middle }.map { it.top } + listOfNotNull(tabBarTop)).minOrNull()
      if (top == 0 && bottom == null) return FULL
      return CoverArea(top, (bottom ?: screenHeight) - top)
    }

    private const val MAX_TAB_SHARE = 0.15
  }
}
