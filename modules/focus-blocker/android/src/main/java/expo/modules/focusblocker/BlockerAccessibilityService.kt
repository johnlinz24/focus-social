package expo.modules.focusblocker

import android.accessibilityservice.AccessibilityService
import android.graphics.Rect
import android.os.Build
import android.os.Handler
import android.os.Looper
import android.os.SystemClock
import android.util.Log
import android.view.WindowManager
import android.view.accessibility.AccessibilityEvent
import android.view.accessibility.AccessibilityNodeInfo
import android.view.accessibility.AccessibilityWindowInfo

/**
 * Watches which screen of the covered apps is in front and shows or hides the block screen. Runs without JS: it
 * decides from the stored policy and session alone.
 */
class BlockerAccessibilityService : AccessibilityService() {
  private val handler = Handler(Looper.getMainLooper())
  private lateinit var store: BlockerStore
  private lateinit var overlay: BlockOverlay
  private var currentPackage: String? = null
  private var currentCover: BlockDecision.Cover? = null
  private var messagesLabels: List<String> = emptyList()
  private val evaluate = Runnable { evaluateNow() }

  override fun onServiceConnected() {
    store = BlockerStore(this)
    overlay = BlockOverlay(this, onGoBack = ::goBack, onLetMeIn = ::letMeIn, onGoToMessages = ::goToMessages)
    instance = this
    SessionController.onChange?.invoke() // the app's "Blocker" status changes
  }

  override fun onDestroy() {
    instance = null
    SessionController.onChange?.invoke()
    if (::overlay.isInitialized) overlay.hide()
    handler.removeCallbacksAndMessages(null)
    super.onDestroy()
  }

  override fun onInterrupt() = Unit

  override fun onAccessibilityEvent(event: AccessibilityEvent) {
    if (event.eventType == AccessibilityEvent.TYPE_WINDOWS_CHANGED) {
      // A window opened, closed or moved (a Reel viewer, a story, a dialog): look at the app in front again.
      if (currentPackage != null) schedule()
      return
    }
    val pkg = event.packageName?.toString() ?: return
    if (pkg == packageName) return // our own block screen
    val covered = pkg in store.policy.allPackages
    if (!covered) {
      // Another app (or the launcher) came to the front: the block screen goes away with the blocked app.
      if (event.eventType == AccessibilityEvent.TYPE_WINDOW_STATE_CHANGED && !isSystemUi(pkg)) {
        currentPackage = null
        handler.removeCallbacks(evaluate)
        hideCover()
      }
      return
    }
    currentPackage = pkg
    schedule()
  }

  private fun schedule() {
    handler.removeCallbacks(evaluate)
    handler.postDelayed(evaluate, DEBOUNCE_MS)
  }

  /** Re-runs the decision for the app in front, e.g. after the policy or the session changed. */
  fun refresh() {
    handler.removeCallbacks(evaluate)
    handler.post(evaluate)
  }

  private fun evaluateNow() {
    val pkg = currentPackage ?: return hideCover()
    val policy = store.policy
    val app = policy.appForPackage(pkg) ?: return hideCover()
    val root = findRoot(pkg) ?: return Unit.also { Log.i(TAG, "pkg=$pkg: no window root, cover unchanged") }
    val nodes = ArrayList<NodeInfo>(MAX_NODES)
    val tabBarTop = collect(root, nodes, app.tabBarViewIds)

    val now = SystemClock.elapsedRealtime()
    val clock = store.sessionClock(now)
    val info = clock?.phaseAt(now)
    val session = info?.let { ActiveSession(it.phase, clock.blockMessages) }
    val allowances = store.allowances
    val matched = Matcher.match(policy, pkg, nodes)
    val decision = Decision.decide(policy, pkg, matched, session, allowances, now)

    scheduleRecheck(now, info, allowances, app.appId)
    Log.i(TAG, "pkg=$pkg root=${root.packageName} nodes=${nodes.size} tabTop=$tabBarTop matched=$matched -> $decision")

    when (decision) {
      is BlockDecision.Hide -> hideCover()
      is BlockDecision.Cover -> {
        currentCover = decision
        messagesLabels = Shortcut.messagesTabLabels(policy, decision, inSession = session != null && session.phase != Phase.DONE)
        val section = policy.section(decision.sectionId)
        val appLabel = APP_LABELS[app.appId] ?: app.appId
        val content = if (clock != null && info != null && info.phase == Phase.WORK) {
          val until = SessionText.clockTime(System.currentTimeMillis() + info.remainingMs)
          val next = if (info.lastLap) "Done at $until" else "Break at $until"
          val scope = if (decision.fullScreen) "Everything is blocked" else "Only messages are open"
          CoverContent(
            key = "session:${decision.sectionId}:${clock.paused}:$until",
            title = if (clock.paused) "${clock.setName} is paused." else "${clock.setName}.\n$next.",
            body = if (clock.paused) "$scope while it's paused." else "$scope until then.",
            note = null, noteBy = null, allowBypass = false, showMessages = messagesLabels.isNotEmpty(),
          )
        } else {
          val what = if (section == null || section.wholeApp) appLabel else "$appLabel ${section.label}"
          CoverContent(
            key = "rule:${decision.sectionId}",
            title = "$what is blocked.",
            body = null,
            note = decision.note,
            noteBy = decision.note?.let { "You, blocking ${section?.takeUnless { s -> s.wholeApp }?.label ?: appLabel}" },
            allowBypass = decision.allowBypass,
            showMessages = messagesLabels.isNotEmpty(),
          )
        }
        val area = CoverArea.of(decision.fullScreen, tabBarTop, nodes.filter { it.selected && it.visible }, screenHeight())
        overlay.show(content, area)
        Log.i(TAG, "cover ${decision.sectionId} area=$area key=${content.key}")
      }
    }
  }

  private fun screenHeight(): Int =
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
      getSystemService(WindowManager::class.java).currentWindowMetrics.bounds.height()
    } else {
      @Suppress("DEPRECATION") android.util.DisplayMetrics().also { getSystemService(WindowManager::class.java).defaultDisplay.getRealMetrics(it) }.heightPixels
    }

  private fun hideCover() {
    currentCover = null
    if (::overlay.isInitialized) overlay.hide()
  }

  /** Come back when an allowance runs out or the session phase ends, even if the screen doesn't change. */
  private fun scheduleRecheck(now: Long, info: PhaseInfo?, allowances: Map<String, Long>, appId: String) {
    handler.removeCallbacks(recheck)
    val times = buildList {
      if (info != null && info.phase != Phase.DONE) add(now + info.remainingMs)
      allowances.filter { (id, until) -> id.startsWith("$appId.") && until > now }.values.forEach { add(it) }
    }
    val next = times.minOrNull() ?: return
    handler.postDelayed(recheck, (next - now + 50).coerceAtLeast(50))
  }

  private val recheck = Runnable { evaluateNow() }

  private fun goBack() {
    val cover = currentCover
    hideCover()
    val action = if (cover?.fullScreen == true) GLOBAL_ACTION_HOME else GLOBAL_ACTION_BACK
    performGlobalAction(action)
  }

  /** Taps the app's Messages tab under the cover. */
  private fun goToMessages() {
    val labels = messagesLabels.map { it.trim().lowercase() }
    val pkg = currentPackage ?: return
    val root = findRoot(pkg) ?: return
    val queue = ArrayDeque<AccessibilityNodeInfo>().apply { add(root) }
    var seen = 0
    while (queue.isNotEmpty() && seen++ < MAX_NODES) {
      val n = queue.removeFirst()
      if (!n.isVisibleToUser) continue
      val names = listOfNotNull(n.contentDescription, n.text).map { it.toString().trim().lowercase() }
      if (names.any { it in labels }) {
        var target: AccessibilityNodeInfo? = n
        while (target != null && !target.isClickable) target = target.parent
        if (target?.performAction(AccessibilityNodeInfo.ACTION_CLICK) == true) {
          hideCover()
          refresh()
        }
        Log.i(TAG, "go to messages: tapped=${target != null}")
        return
      }
      for (i in 0 until n.childCount) n.getChild(i)?.let(queue::add)
    }
    Log.i(TAG, "go to messages: no tab labelled $labels")
  }

  private fun letMeIn() {
    val cover = currentCover ?: return
    val now = SystemClock.elapsedRealtime()
    store.allow(cover.sectionId, now + ALLOWANCE_MS, now)
    store.appendEvent("bypass", sectionId = cover.sectionId, note = cover.note)
    hideCover()
    refresh()
  }

  /**
   * The app's window as it is now. The framework caches nodes and windows for the service and only refreshes them on
   * the events it delivers, so a cached tree can still show a screen the user already left (a Reel, a story). Drop
   * the cache first where Android allows it, and refresh the root either way.
   */
  private fun findRoot(pkg: String): AccessibilityNodeInfo? {
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.UPSIDE_DOWN_CAKE) clearCache()
    val root = rootInActiveWindow?.takeIf { it.packageName?.toString() == pkg }
      ?: windows // top-most first
        .filter { it.type == AccessibilityWindowInfo.TYPE_APPLICATION }
        .mapNotNull { it.root }
        .firstOrNull { it.packageName?.toString() == pkg }
    return root?.takeIf { it.refresh() }
  }

  /** Names of the nodes inside [n] (a few levels, capped), for selected boxes without a name of their own. */
  private fun labelsInside(n: AccessibilityNodeInfo): List<String> {
    val labels = ArrayList<String>()
    val queue = ArrayDeque<Pair<AccessibilityNodeInfo, Int>>().apply { add(n to 0) }
    var seen = 0
    while (queue.isNotEmpty() && seen++ < 20) {
      val (node, depth) = queue.removeFirst()
      if (node !== n) listOfNotNull(node.contentDescription, node.text).map { it.toString() }.filterTo(labels) { it.isNotBlank() }
      if (depth < 3) for (i in 0 until node.childCount) node.getChild(i)?.let { queue.add(it to depth + 1) }
    }
    return labels
  }

  /** Breadth-first walk (capped); returns the top of the tab bar in screen pixels if one was found. */
  private fun collect(root: AccessibilityNodeInfo, out: MutableList<NodeInfo>, tabBarIds: List<String>): Int? {
    val queue = ArrayDeque<AccessibilityNodeInfo>().apply { add(root) }
    var tabTop: Int? = null
    val rect = Rect()
    while (queue.isNotEmpty() && out.size < MAX_NODES) {
      val n = queue.removeFirst()
      val id = n.viewIdResourceName
      // A pager keeps neighbouring pages (Reels next to Messages) in the tree, off screen: skip them and their children.
      if (!n.isVisibleToUser) continue
      n.getBoundsInScreen(rect)
      val desc = n.contentDescription?.toString()
      val text = n.text?.toString()
      val children = if (n.isSelected && desc.isNullOrBlank() && text.isNullOrBlank()) labelsInside(n) else emptyList()
      out += NodeInfo(id, desc, text, n.isSelected, visible = true, top = rect.top, bottom = rect.bottom, childLabels = children)
      if (tabTop == null && id != null && id in tabBarIds && rect.height() > 0) tabTop = rect.top
      for (i in 0 until n.childCount) n.getChild(i)?.let(queue::add)
    }
    return tabTop
  }

  private fun isSystemUi(pkg: String) = pkg == "com.android.systemui" || pkg.startsWith("com.samsung.android.app.cocktail")

  companion object {
    private const val TAG = "FocusBlocker"
    private const val DEBOUNCE_MS = 150L
    private const val MAX_NODES = 400
    const val ALLOWANCE_MS = 300_000L

    private val APP_LABELS = mapOf(
      "instagram" to "Instagram", "tiktok" to "TikTok", "facebook" to "Facebook",
      "messenger" to "Messenger", "x" to "X", "linkedin" to "LinkedIn",
    )

    @Volatile var instance: BlockerAccessibilityService? = null
      private set
  }
}
