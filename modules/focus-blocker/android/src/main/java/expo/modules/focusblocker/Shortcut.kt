package expo.modules.focusblocker

/** The "Go to Messages" button on a block screen. */
object Shortcut {
  /**
   * Labels of the app's Messages tab to tap from [cover], or empty when the cover shouldn't offer it: a full-screen
   * cover (Messages are blocked too), an app without a Messages section, or Messages blocked by a rule outside a
   * session (a session that leaves the tab bar usable always leaves Messages open).
   */
  fun messagesTabLabels(policy: Policy, cover: BlockDecision.Cover, inSession: Boolean): List<String> {
    if (cover.fullScreen) return emptyList()
    val appId = policy.section(cover.sectionId)?.appId ?: return emptyList()
    val messages = policy.sectionsOf(appId).firstOrNull { it.isMessages && !it.wholeApp } ?: return emptyList()
    if (messages.id == cover.sectionId) return emptyList()
    if (!inSession && policy.normalBlock(messages.id) != null) return emptyList()
    return messages.matcher?.selectedTabLabels.orEmpty()
  }
}
