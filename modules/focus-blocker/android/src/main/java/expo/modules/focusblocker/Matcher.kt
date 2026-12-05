package expo.modules.focusblocker

/** One accessibility node, reduced to what matching needs. */
data class NodeInfo(
  val viewId: String?,
  val contentDescription: String?,
  val text: String?,
  val selected: Boolean,
  /** False for nodes off screen, such as a neighbouring page a pager keeps loaded. */
  val visible: Boolean = true,
)

object Matcher {
  /** Section ids of [packageName]'s app whose matcher fits any of [nodes]. */
  fun match(policy: Policy, packageName: String, nodes: List<NodeInfo>): Set<String> {
    val app = policy.appForPackage(packageName) ?: return emptySet()
    @Suppress("NAME_SHADOWING") val nodes = nodes.filter { it.visible }
    val viewIds = nodes.mapNotNullTo(HashSet()) { it.viewId }
    val descriptions = nodes.mapNotNullTo(HashSet()) { it.contentDescription?.trim()?.lowercase() }
    val selectedLabels = nodes.filter { it.selected }
      .flatMapTo(HashSet()) { listOfNotNull(it.text, it.contentDescription).map { s -> s.trim().lowercase() } }

    return policy.sectionsOf(app.appId)
      .filter { section ->
        val m = section.matcher ?: return@filter false
        m.viewIds.any { it in viewIds } ||
          m.contentDescriptions.any { it.trim().lowercase() in descriptions } ||
          m.selectedTabLabels.any { it.trim().lowercase() in selectedLabels }
      }
      .mapTo(LinkedHashSet()) { it.id }
  }
}
