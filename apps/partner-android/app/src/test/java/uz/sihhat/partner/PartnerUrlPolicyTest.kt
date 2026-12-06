package uz.sihhat.partner

import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test

class PartnerUrlPolicyTest {

    private val configuredHost = "www.sihhat.uz"
    private val defaultUrl = "https://www.sihhat.uz/hamkorlar"

    @Test
    fun partnerPanelAndApiUrlsLoadInApp() {
        assertEquals(
            NavigationAction.LOAD_IN_APP,
            PartnerUrlPolicy.classifyNavigation("https://www.sihhat.uz/hamkorlar", configuredHost),
        )
        assertEquals(
            NavigationAction.LOAD_IN_APP,
            PartnerUrlPolicy.classifyNavigation("https://sihhat.uz/hamkorlar/bookings?booking=abc", configuredHost),
        )
        assertEquals(
            NavigationAction.LOAD_IN_APP,
            PartnerUrlPolicy.classifyNavigation("https://www.sihhat.uz/api/partner/reports/export?format=csv", configuredHost),
        )
        assertEquals(
            NavigationAction.LOAD_IN_APP,
            PartnerUrlPolicy.classifyNavigation("https://www.sihhat.uz/media/123", configuredHost),
        )
    }

    @Test
    fun nonPartnerPagesAndExternalLinksOpenExternally() {
        assertEquals(
            NavigationAction.OPEN_EXTERNAL,
            PartnerUrlPolicy.classifyNavigation("https://www.sihhat.uz/", configuredHost),
        )
        assertEquals(
            NavigationAction.OPEN_EXTERNAL,
            PartnerUrlPolicy.classifyNavigation("https://www.sihhat.uz/superadmin", configuredHost),
        )
        assertEquals(
            NavigationAction.OPEN_EXTERNAL,
            PartnerUrlPolicy.classifyNavigation("https://t.me/sihhat_admins_bot", configuredHost),
        )
        assertEquals(
            NavigationAction.OPEN_EXTERNAL,
            PartnerUrlPolicy.classifyNavigation("tel:+998901234567", configuredHost),
        )
        assertEquals(
            NavigationAction.OPEN_EXTERNAL,
            PartnerUrlPolicy.classifyNavigation("mailto:info@sihhat.uz", configuredHost),
        )
    }

    @Test
    fun insecureSchemesAreBlocked() {
        assertEquals(
            NavigationAction.BLOCK,
            PartnerUrlPolicy.classifyNavigation("http://www.sihhat.uz/hamkorlar", configuredHost),
        )
        assertEquals(
            NavigationAction.BLOCK,
            PartnerUrlPolicy.classifyNavigation("javascript:alert(1)", configuredHost),
        )
        assertEquals(
            NavigationAction.BLOCK,
            PartnerUrlPolicy.classifyNavigation("file:///etc/passwd", configuredHost),
        )
    }

    @Test
    fun trustedBridgeOriginRejectsExternalAndHttpOrigins() {
        assertTrue(PartnerUrlPolicy.isTrustedBridgeOrigin("https://www.sihhat.uz/hamkorlar", configuredHost))
        assertTrue(PartnerUrlPolicy.isTrustedBridgeOrigin("https://sihhat.uz/hamkorlar/today", configuredHost))
        assertFalse(PartnerUrlPolicy.isTrustedBridgeOrigin("http://www.sihhat.uz/hamkorlar", configuredHost))
        assertFalse(PartnerUrlPolicy.isTrustedBridgeOrigin("https://evil.example/hamkorlar", configuredHost))
        assertFalse(PartnerUrlPolicy.isTrustedBridgeOrigin("https://sihhat.uz.evil.com/hamkorlar", configuredHost))
    }

    @Test
    fun resolveInitialUrlKeepsValidPartnerDeepLinksAndRejectsOthers() {
        assertEquals(
            "https://www.sihhat.uz/hamkorlar/bookings?booking=42",
            PartnerUrlPolicy.resolveInitialUrl(
                "https://sihhat.uz/hamkorlar/bookings?booking=42",
                defaultUrl,
                configuredHost,
            ),
        )
        assertEquals(
            defaultUrl,
            PartnerUrlPolicy.resolveInitialUrl("https://www.sihhat.uz/superadmin", defaultUrl, configuredHost),
        )
        assertEquals(
            defaultUrl,
            PartnerUrlPolicy.resolveInitialUrl("https://evil.example/hamkorlar", defaultUrl, configuredHost),
        )
        assertEquals(
            defaultUrl,
            PartnerUrlPolicy.resolveInitialUrl(null, defaultUrl, configuredHost),
        )
    }

    @Test
    fun userAgentStripsWebViewTokenAndAppendsAppMarkerOnce() {
        val raw = "Mozilla/5.0 (Linux; Android 14; SM-A165F Build/UP1A; wv) AppleWebKit/537.36 Chrome/128.0.0.0 Mobile Safari/537.36"
        val built = PartnerUrlPolicy.buildUserAgent(raw, "1.0.0")
        assertFalse(built.contains("; wv"))
        assertTrue(built.contains("SM-A165F"))
        assertTrue(built.endsWith("SihhatHamkorAPK/1.0.0"))
        assertEquals(built, PartnerUrlPolicy.buildUserAgent(built, "1.0.0"))
    }

    @Test
    fun fileNameSanitizationStripsTraversalAndInfersExtension() {
        assertEquals(
            "sihhat-report-2026-11.xlsx",
            PartnerUrlPolicy.sanitizeFileName("../dir/sihhat-report-2026-11.xlsx", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"),
        )
        assertEquals(
            "hisobot.csv",
            PartnerUrlPolicy.sanitizeFileName("hisobot", "text/csv; charset=utf-8"),
        )
        assertEquals(
            "sihhat-hamkor-fayl.pdf",
            PartnerUrlPolicy.sanitizeFileName("...", "application/pdf"),
        )
    }

    @Test
    fun normalizeAcceptTypesMapsExtensionsAndMimes() {
        val types = PartnerUrlPolicy.normalizeAcceptTypes(arrayOf("image/*,.pdf", ".jpg,.webp"))
        assertEquals(listOf("image/*", "application/pdf", "image/jpeg", "image/webp"), types)
    }
}
