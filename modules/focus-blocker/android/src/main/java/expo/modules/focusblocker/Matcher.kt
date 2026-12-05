package expo.modules.focusblocker

/** One accessibility node, reduced to what matching needs. */
data class NodeInfo(
  val viewId: String?,
  val contentDescription: String?,
  val text: String?,
  val selected: Boolean,
  /** False for nodes off screen, such as a neighbouring page a pager keeps loaded. */
  val visible: Boolean = true,
  /** Bounds in screen pixels (top and bottom only), used to place the block screen next to the tab bar. */
  val top: Int = 0,
  val bottom: Int = 0,
  /** For a selected node without a name of its own: the names of the nodes inside it (X puts tab names there). */
  val childLabels: List<String> = emptyList(),
)

object Matcher {
  /** Section ids of [packageName]'s app whose matcher fits any of [nodes]. */
  fun match(policy: Policy, packageName: String, nodes: List<NodeInfo>): Set<String> {
    val app = policy.appForPackage(packageName) ?: return emptySet()
    @Suppress("NAME_SHADOWING") val nodes = nodes.filter { it.visible }
    val viewIds = nodes.mapNotNullTo(HashSet()) { it.viewId }
    val descriptions = nodes.mapNotNullTo(HashSet()) { it.contentDescription?.trim()?.lowercase() }
    val selectedLabels = nodes.filter { it.selected }.flatMapTo(HashSet()) { tabNames(it) }

    return policy.sectionsOf(app.appId)
      .filter { section ->
        val m = section.matcher ?: return@filter false
        m.viewIds.any { it in viewIds } ||
          m.contentDescriptions.any { it.trim().lowercase() in descriptions } ||
          m.selectedTabLabels.any { it.trim().lowercase() in selectedLabels }
      }
      .mapTo(LinkedHashSet()) { it.id }
  }

  /**
   * A tab's names, lowercased. Some apps add the position after a comma ("Reels, tab 2 of 6" on Facebook); the name
   * is the part before it, so "Home" matches "Home, tab 1 of 6" but not "Home and away".
   */
  private fun tabNames(n: NodeInfo): List<String> {
    val own = listOfNotNull(n.text, n.contentDescription).filter { it.isNotBlank() }
    return own.ifEmpty { n.childLabels }.map { it.substringBefore(',').trim().lowercase() }
  }
}
