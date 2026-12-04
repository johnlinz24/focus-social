package expo.modules.focusblocker

/** The policy compiled by JS (see __tests__/features-rules-policy-fixture.test.ts). */
object TestPolicy {
  val json: String by lazy {
    requireNotNull(TestPolicy::class.java.classLoader?.getResource("policy.json")) { "policy.json fixture missing" }.readText()
  }
  val policy: Policy by lazy { Policy.parse(json) }

  /** The fixture with nothing blocked normally. */
  val unblocked: Policy by lazy { policy.copy(normalBlocks = emptyList()) }
}
