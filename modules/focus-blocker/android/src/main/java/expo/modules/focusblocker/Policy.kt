package expo.modules.focusblocker

import org.json.JSONArray
import org.json.JSONObject

/** Mirrors the TS `BlockerPolicy` (src/features/rules/policy.ts). Field names are the contract. */
data class SectionMatcher(
  val viewIds: List<String> = emptyList(),
  val contentDescriptions: List<String> = emptyList(),
  val selectedTabLabels: List<String> = emptyList(),
)

data class PolicyApp(val appId: String, val packages: List<String>, val tabBarViewIds: List<String>)

data class PolicySection(
  val id: String,
  val appId: String,
  val label: String,
  val isMessages: Boolean,
  val wholeApp: Boolean,
  val matcher: SectionMatcher?,
)

data class NormalBlock(val sectionId: String, val note: String?)

data class Policy(
  val apps: List<PolicyApp>,
  val sections: List<PolicySection>,
  val normalBlocks: List<NormalBlock>,
) {
  fun appForPackage(packageName: String): PolicyApp? = apps.firstOrNull { packageName in it.packages }

  fun section(id: String): PolicySection? = sections.firstOrNull { it.id == id }

  fun sectionsOf(appId: String): List<PolicySection> = sections.filter { it.appId == appId }

  fun normalBlock(sectionId: String): NormalBlock? = normalBlocks.firstOrNull { it.sectionId == sectionId }

  /** Every package the policy covers, for the accessibility service's filter. */
  val allPackages: Set<String> get() = apps.flatMap { it.packages }.toSet()

  companion object {
    val EMPTY = Policy(emptyList(), emptyList(), emptyList())

    fun parse(json: String): Policy {
      val root = JSONObject(json)
      return Policy(
        apps = root.getJSONArray("apps").objects().map {
          PolicyApp(it.getString("appId"), it.getJSONArray("packages").strings(), it.getJSONArray("tabBarViewIds").strings())
        },
        sections = root.getJSONArray("sections").objects().map {
          PolicySection(
            id = it.getString("id"),
            appId = it.getString("appId"),
            label = it.getString("label"),
            isMessages = it.getBoolean("isMessages"),
            wholeApp = it.getBoolean("wholeApp"),
            matcher = it.optJSONObject("matcher")?.let { m ->
              SectionMatcher(
                viewIds = m.optJSONArray("viewIds")?.strings() ?: emptyList(),
                contentDescriptions = m.optJSONArray("contentDescriptions")?.strings() ?: emptyList(),
                selectedTabLabels = m.optJSONArray("selectedTabLabels")?.strings() ?: emptyList(),
              )
            },
          )
        },
        normalBlocks = root.getJSONArray("normalBlocks").objects().map {
          NormalBlock(it.getString("sectionId"), it.optStringOrNull("note"))
        },
      )
    }
  }
}

internal fun JSONArray.objects(): List<JSONObject> = (0 until length()).map { getJSONObject(it) }

internal fun JSONArray.strings(): List<String> = (0 until length()).map { getString(it) }

internal fun JSONObject.optStringOrNull(key: String): String? = if (isNull(key) || !has(key)) null else getString(key)
