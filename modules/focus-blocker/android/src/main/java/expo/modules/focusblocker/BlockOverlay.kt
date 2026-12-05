package expo.modules.focusblocker

import android.accessibilityservice.AccessibilityService
import android.graphics.PixelFormat
import android.graphics.Typeface
import android.graphics.drawable.GradientDrawable
import android.os.Handler
import android.os.Looper
import android.util.TypedValue
import android.view.Gravity
import android.view.View
import android.view.WindowManager
import android.widget.Button
import android.widget.LinearLayout
import android.widget.TextView
import androidx.core.content.ContextCompat

/** What the block screen shows. */
data class CoverContent(
  val key: String,
  val title: String,
  val body: String?,
  val note: String?,
  val noteBy: String?,
  val allowBypass: Boolean,
  /** Offer "Go to Messages" (the app's Messages tab is open). */
  val showMessages: Boolean = false,
)

/**
 * The block screen: a TYPE_ACCESSIBILITY_OVERLAY window over a [CoverArea] that leaves the app's tab bar (at the top
 * or the bottom) uncovered, or the full screen. Touches outside it reach the app, so the tab bar works.
 */
class BlockOverlay(
  private val service: AccessibilityService,
  private val onGoBack: () -> Unit,
  private val onLetMeIn: () -> Unit,
  private val onGoToMessages: () -> Unit,
) {
  private val wm = service.getSystemService(WindowManager::class.java)
  private val handler = Handler(Looper.getMainLooper())
  private var view: View? = null
  private var shown: Pair<CoverContent, CoverArea>? = null
  private var countdown: Runnable? = null

  val isShowing: Boolean get() = view != null

  fun show(content: CoverContent, area: CoverArea) {
    if (shown == content to area) return
    hide()
    val root = build(content, belowTabs = area.top > 0)
    val params = WindowManager.LayoutParams(
      WindowManager.LayoutParams.MATCH_PARENT,
      area.height ?: WindowManager.LayoutParams.MATCH_PARENT,
      WindowManager.LayoutParams.TYPE_ACCESSIBILITY_OVERLAY,
      // NOT_FOCUSABLE: the app underneath keeps input focus, so its back gesture, keyboard and accessibility tree
      // stay its own.
      WindowManager.LayoutParams.FLAG_NOT_TOUCH_MODAL or WindowManager.LayoutParams.FLAG_LAYOUT_IN_SCREEN or
        WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE,
      PixelFormat.OPAQUE,
    ).apply {
      gravity = Gravity.TOP
      y = area.top
    }
    wm.addView(root, params)
    view = root
    shown = content to area
  }

  fun hide() {
    countdown?.let { handler.removeCallbacks(it) }
    countdown = null
    view?.let { runCatching { wm.removeView(it) } }
    view = null
    shown = null
  }

  private fun dp(v: Int) = TypedValue.applyDimension(TypedValue.COMPLEX_UNIT_DIP, v.toFloat(), service.resources.displayMetrics).toInt()

  private fun color(id: Int) = ContextCompat.getColor(service, id)

  private fun text(s: String, sizeSp: Float, colorId: Int, style: Int = Typeface.NORMAL) = TextView(service).apply {
    text = s
    setTextSize(TypedValue.COMPLEX_UNIT_SP, sizeSp)
    setTextColor(color(colorId))
    setTypeface(typeface, style)
    setLineSpacing(0f, 1.25f)
  }

  private fun button(label: String, primary: Boolean) = Button(service).apply {
    text = label
    isAllCaps = false
    setTextSize(TypedValue.COMPLEX_UNIT_SP, 16f)
    minHeight = dp(52)
    setTextColor(color(if (primary) R.color.fb_paper else R.color.fb_ink))
    background = GradientDrawable().apply {
      cornerRadius = dp(26).toFloat()
      if (primary) setColor(color(R.color.fb_ink)) else setStroke(dp(1), color(R.color.fb_edge))
    }
  }

  private fun build(c: CoverContent, belowTabs: Boolean): View {
    val root = LinearLayout(service).apply {
      orientation = LinearLayout.VERTICAL
      setBackgroundColor(color(R.color.fb_paper))
      setPadding(dp(24), dp(if (belowTabs) 32 else 72), dp(24), dp(24))
      isClickable = true
    }
    root.addView(text(c.title, 26f, R.color.fb_ink, Typeface.BOLD))
    c.body?.let { root.addView(text(it, 16f, R.color.fb_muted).apply { setPadding(0, dp(8), 0, 0) }) }
    c.note?.let {
      root.addView(text(it, 20f, R.color.fb_pen, Typeface.ITALIC).apply { setPadding(0, dp(28), 0, 0) })
      c.noteBy?.let { by -> root.addView(text(by, 13f, R.color.fb_muted).apply { setPadding(0, dp(6), 0, 0) }) }
    }
    root.addView(View(service), LinearLayout.LayoutParams(0, 0, 1f))

    val lp = { LinearLayout.LayoutParams(LinearLayout.LayoutParams.MATCH_PARENT, LinearLayout.LayoutParams.WRAP_CONTENT).apply { topMargin = dp(12) } }
    if (c.allowBypass) {
      val letMeIn = button("", primary = false).apply { isEnabled = false; alpha = 0.6f }
      var left = WAIT_SECONDS
      val tick = object : Runnable {
        override fun run() {
          if (left > 0) {
            letMeIn.text = "Let me in for 5 min (${left}s)"
            left -= 1
            handler.postDelayed(this, 1_000)
          } else {
            letMeIn.text = "Let me in for 5 min"
            letMeIn.isEnabled = true
            letMeIn.alpha = 1f
          }
        }
      }
      countdown = tick
      tick.run()
      letMeIn.setOnClickListener { onLetMeIn() }
      root.addView(letMeIn, lp())
    }
    if (c.showMessages) {
      root.addView(button("Go to Messages", primary = true).apply { setOnClickListener { onGoToMessages() } }, lp())
    }
    root.addView(button("Go back", primary = !c.showMessages).apply { setOnClickListener { onGoBack() } }, lp())
    return root
  }

  companion object {
    const val WAIT_SECONDS = 10
  }
}
